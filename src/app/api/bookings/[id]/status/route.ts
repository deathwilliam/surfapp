import { auth } from '@/lib/auth';
import prisma from '@/lib/prisma';
import { NextRequest, NextResponse } from 'next/server';
import { BookingStatus } from '@prisma/client';

class StatusConflictError extends Error {}

export async function PATCH(
    request: NextRequest,
    { params }: { params: Promise<{ id: string }> }
) {
    try {
        const session = await auth();
        if (!session?.user) {
            return NextResponse.json({ error: 'No autorizado' }, { status: 401 });
        }

        const { id } = await params;
        const body = await request.json();
        const { status, cancellationReason } = body;

        // Validate status
        if (!Object.values(BookingStatus).includes(status)) {
            return NextResponse.json({ error: 'Estado inválido' }, { status: 400 });
        }

        // Get booking with relations
        const booking = await prisma.booking.findUnique({
            where: { id },
            include: {
                instructor: { include: { user: true } },
                student: true,
            },
        });

        if (!booking) {
            return NextResponse.json({ error: 'Reserva no encontrada' }, { status: 404 });
        }

        // Authorization checks
        const isStudent = booking.studentId === session.user.id;
        const isInstructor = booking.instructor.userId === session.user.id;

        if (!isStudent && !isInstructor) {
            return NextResponse.json({ error: 'No autorizado' }, { status: 403 });
        }

        // Business logic for status transitions
        switch (status) {
            case BookingStatus.confirmed:
                // Only instructor can confirm
                if (!isInstructor) {
                    return NextResponse.json(
                        { error: 'Solo el instructor puede confirmar' },
                        { status: 403 }
                    );
                }
                if (booking.status !== BookingStatus.pending) {
                    return NextResponse.json(
                        { error: 'Solo se pueden confirmar reservas pendientes' },
                        { status: 400 }
                    );
                }
                break;

            case BookingStatus.cancelled:
                if (booking.status === BookingStatus.cancelled) {
                    return NextResponse.json({ error: 'La reserva ya fue cancelada' }, { status: 409 });
                }
                // Both can cancel, but only pending or confirmed bookings
                if (booking.status !== BookingStatus.pending && booking.status !== BookingStatus.confirmed) {
                    return NextResponse.json(
                        { error: 'No se puede cancelar esta reserva' },
                        { status: 400 }
                    );
                }
                if (!cancellationReason) {
                    return NextResponse.json(
                        { error: 'Se requiere una razón de cancelación' },
                        { status: 400 }
                    );
                }
                break;

            case BookingStatus.completed:
                // Only instructor can mark as completed
                if (!isInstructor) {
                    return NextResponse.json(
                        { error: 'Solo el instructor puede completar' },
                        { status: 403 }
                    );
                }
                if (booking.status !== BookingStatus.confirmed) {
                    return NextResponse.json(
                        { error: 'Solo se pueden completar reservas confirmadas' },
                        { status: 400 }
                    );
                }
                break;

            case BookingStatus.no_show:
                // Only instructor can mark as no-show
                if (!isInstructor) {
                    return NextResponse.json(
                        { error: 'Solo el instructor puede marcar como no show' },
                        { status: 403 }
                    );
                }
                if (booking.status !== BookingStatus.confirmed) {
                    return NextResponse.json(
                        { error: 'Solo se pueden marcar como no show reservas confirmadas' },
                        { status: 400 }
                    );
                }
                break;

            default:
                return NextResponse.json({ error: 'Transición de estado inválida' }, { status: 400 });
        }

        // Update booking
        const updatedBooking = await prisma.$transaction(async (tx) => {
            // Compare-and-set on the status validated above, so two concurrent
            // requests (e.g. double cancel) cannot both apply their side
            // effects (availability decrement, totalClasses++).
            const moved = await tx.booking.updateMany({
                where: { id, status: booking.status },
                data: {
                    status,
                    ...(status === BookingStatus.cancelled && {
                        cancellationReason,
                        cancelledBy: session.user.id,
                        cancelledAt: new Date(),
                    }),
                },
            });
            if (moved.count === 0) {
                throw new StatusConflictError();
            }
            const updated = await tx.booking.findUniqueOrThrow({
                where: { id },
                include: {
                    instructor: { include: { user: true } },
                    student: true,
                    location: true,
                },
            });

            // If completed, increment instructor's total classes
            if (status === BookingStatus.completed) {
                await tx.instructorProfile.update({
                    where: { id: booking.instructorId },
                    data: {
                        totalClasses: { increment: 1 },
                    },
                });
            }

            // If cancelled, restore availability
            if (status === BookingStatus.cancelled && booking.availabilityId) {
                await tx.instructorAvailability.updateMany({
                    where: { id: booking.availabilityId, currentBookings: { gt: 0 } },
                    data: {
                        currentBookings: { decrement: 1 },
                        isAvailable: true,
                    },
                });
            }

            // Create notification for the other party
            const recipientId = isInstructor ? booking.studentId : booking.instructor.userId;
            let notificationMessage = '';

            switch (status) {
                case BookingStatus.confirmed:
                    notificationMessage = `Tu reserva ha sido confirmada por ${booking.instructor.user.firstName}`;
                    break;
                case BookingStatus.cancelled:
                    notificationMessage = `Tu reserva ha sido cancelada. Razón: ${cancellationReason}`;
                    break;
                case BookingStatus.completed:
                    notificationMessage = `Tu clase ha sido completada. ¡Deja una reseña!`;
                    break;
                case BookingStatus.no_show:
                    notificationMessage = `Reserva marcada como no show`;
                    break;
            }

            await tx.notification.create({
                data: {
                    userId: recipientId,
                    type: 'booking_update',
                    title: 'Actualización de Reserva',
                    message: notificationMessage,
                    relatedEntityType: 'booking',
                    relatedEntityId: booking.id,
                },
            });

            return updated;
        }).catch((err) => {
            if (err instanceof StatusConflictError) return null;
            throw err;
        });

        if (!updatedBooking) {
            return NextResponse.json(
                { error: 'La reserva cambió de estado mientras tanto. Recarga la página.' },
                { status: 409 }
            );
        }

        // Send status update email
        try {
            if (process.env.RESEND_API_KEY) {
                const { resend } = await import('@/lib/resend');
                const { BookingStatusEmail } = await import('@/components/emails/BookingStatusEmail');

                // Determine recipient
                const recipient = isInstructor ? booking.student : booking.instructor.user;

                // Only send email for relevant statuses
                if (status === BookingStatus.cancelled) {
                    // Send to Student
                    await resend.emails.send({
                        from: 'SurfConnect <bookings@resend.dev>',
                        to: booking.student.email,
                        subject: `Reserva Cancelada`,
                        react: BookingStatusEmail({
                            userName: booking.student.firstName,
                            status: status as any,
                            instructorName: booking.instructor.user.firstName,
                            date: new Date(booking.bookingDate).toLocaleDateString('es-ES'),
                            time: `${new Date(booking.startTime).toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit' })} - ${new Date(booking.endTime).toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit' })}`,
                        }),
                    });

                    // Send to Instructor
                    await resend.emails.send({
                        from: 'SurfConnect <bookings@resend.dev>',
                        to: booking.instructor.user.email,
                        subject: `Reserva Cancelada - ${booking.student.firstName} ${booking.student.lastName}`,
                        react: BookingStatusEmail({
                            userName: booking.instructor.user.firstName,
                            status: status as any,
                            instructorName: booking.instructor.user.firstName,
                            date: new Date(booking.bookingDate).toLocaleDateString('es-ES'),
                            time: `${new Date(booking.startTime).toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit' })} - ${new Date(booking.endTime).toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit' })}`,
                            dashboardUrl: 'https://surfapp-two.vercel.app/dashboard/instructor/bookings',
                        }),
                    });
                } else if (['confirmed', 'completed'].includes(status)) {
                    // Send to recipient
                    const dashboardUrl = isInstructor
                        ? 'https://surfapp-two.vercel.app/dashboard/instructor/bookings' // Instructor confirmed/completed -> student gets email -> student link
                        : 'https://surfapp-two.vercel.app/bookings'; // Student confirmed? (not possible usually for student to confirm) -> instructor gets email

                    // Wait, logic check:
                    // If instructor confirms, student gets email. Link should be student dashboard.
                    // If instructor completes, student gets email. Link should be student dashboard.
                    // `recipient` is defined as: const recipient = isInstructor ? booking.student : booking.instructor.user;

                    // So if isInstructor (instructor action), recipient is student. Student needs /bookings.
                    // If !isInstructor (student action - rare for confirm/complete??), recipient is instructor. Instructor needs /dashboard/instructor/bookings.

                    const targetUrl = isInstructor
                        ? 'https://surfapp-two.vercel.app/bookings'
                        : 'https://surfapp-two.vercel.app/dashboard/instructor/bookings';

                    await resend.emails.send({
                        from: 'SurfConnect <bookings@resend.dev>',
                        to: recipient.email,
                        subject: `Actualización de Reserva: ${status === 'confirmed' ? 'Confirmada' : 'Completada'}`,
                        react: BookingStatusEmail({
                            userName: recipient.firstName,
                            status: status as any,
                            instructorName: booking.instructor.user.firstName,
                            date: new Date(booking.bookingDate).toLocaleDateString('es-ES'),
                            time: `${new Date(booking.startTime).toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit' })} - ${new Date(booking.endTime).toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit' })}`,
                            dashboardUrl: targetUrl,
                        }),
                    });
                }
            }
        } catch (emailError) {
            console.error('Error sending status email:', emailError);
        }

        return NextResponse.json(updatedBooking);
    } catch (error) {
        console.error('Update booking status error:', error);
        return NextResponse.json(
            { error: 'Error al actualizar el estado de la reserva' },
            { status: 500 }
        );
    }
}
