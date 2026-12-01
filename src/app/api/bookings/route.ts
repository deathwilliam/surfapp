import { auth } from '@/lib/auth';
import prisma from '@/lib/prisma';
import { NextResponse } from 'next/server';
import { BookingStatus } from '@prisma/client';

class SlotFullError extends Error {}

export async function POST(req: Request) {
    try {
        const session = await auth();

        if (!session || !session.user) {
            return NextResponse.json(
                { error: 'No autorizado' },
                { status: 401 }
            );
        }

        const body = await req.json();
        const { availabilityId } = body;

        if (!availabilityId || typeof availabilityId !== 'string') {
            return NextResponse.json(
                { error: 'Faltan datos requeridos' },
                { status: 400 }
            );
        }

        // The slot is the source of truth for instructor, location and price.
        // Never trust an instructorId sent by the client (price/assignment spoofing).
        const availability = await prisma.instructorAvailability.findUnique({
            where: { id: availabilityId },
            include: { instructor: { select: { id: true, userId: true, hourlyRate: true, isVerified: true } } },
        });

        if (!availability) {
            return NextResponse.json(
                { error: 'Horario no encontrado' },
                { status: 404 }
            );
        }

        if (!availability.instructor.isVerified) {
            return NextResponse.json(
                { error: 'Este instructor aún no está verificado' },
                { status: 400 }
            );
        }

        if (availability.instructor.userId === session.user.id) {
            return NextResponse.json(
                { error: 'No puedes reservar tu propio horario' },
                { status: 400 }
            );
        }

        // `date` is a DATE column (UTC midnight). Compare calendar days in El
        // Salvador's timezone: comparing in UTC would reject same-day slots
        // from 18:00 local time on (UTC-6).
        const todaySV = new Date().toLocaleDateString('en-CA', { timeZone: 'America/El_Salvador' });
        if (availability.date.toISOString().slice(0, 10) < todaySV) {
            return NextResponse.json(
                { error: 'Este horario ya pasó' },
                { status: 400 }
            );
        }

        const instructorId = availability.instructor.userId;

        const booking = await prisma
            .$transaction(async (tx) => {
                // Atomic seat reservation: only succeeds while there is room,
                // so two concurrent requests cannot overbook the slot.
                const reserved = await tx.instructorAvailability.updateMany({
                    where: {
                        id: availabilityId,
                        isAvailable: true,
                        currentBookings: { lt: availability.maxStudents },
                    },
                    data: { currentBookings: { increment: 1 } },
                });
                if (reserved.count === 0) {
                    throw new SlotFullError();
                }

                const slot = await tx.instructorAvailability.findUniqueOrThrow({
                    where: { id: availabilityId },
                    select: { currentBookings: true, maxStudents: true },
                });
                if (slot.currentBookings >= slot.maxStudents) {
                    await tx.instructorAvailability.update({
                        where: { id: availabilityId },
                        data: { isAvailable: false },
                    });
                }

                return tx.booking.create({
                    data: {
                        studentId: session.user.id,
                        instructorId: availability.instructor.id,
                        availabilityId,
                        locationId: availability.locationId,
                        bookingDate: availability.date,
                        startTime: availability.startTime,
                        endTime: availability.endTime,
                        status: BookingStatus.pending,
                        price: Number(availability.instructor.hourlyRate),
                    },
                });
            })
            .catch((err) => {
                if (err instanceof SlotFullError) return null;
                throw err;
            });

        if (!booking) {
            return NextResponse.json(
                { error: 'Este horario ya no tiene disponibilidad' },
                { status: 409 }
            );
        }

        // Send notification email to instructor
        try {
            if (process.env.RESEND_API_KEY) {
                const { resend } = await import('@/lib/resend');
                const { BookingNotificationEmail } = await import('@/components/emails/BookingNotificationEmail');

                // Fetch instructor email and details
                const instructor = await prisma.user.findUnique({
                    where: { id: instructorId },
                });

                const location = await prisma.location.findUnique({
                    where: { id: availability.locationId },
                });

                if (instructor && location) {
                    await resend.emails.send({
                        from: 'SurfConnect <bookings@resend.dev>',
                        to: instructor.email,
                        subject: 'Nueva Solicitud de Reserva',
                        react: BookingNotificationEmail({
                            instructorName: instructor.firstName,
                            studentName: session.user.firstName || 'Un estudiante',
                            date: new Date(availability.date).toLocaleDateString('es-ES'),
                            time: `${new Date(availability.startTime).toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit' })} - ${new Date(availability.endTime).toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit' })}`,
                            location: location.name,
                            bookingId: booking.id,
                        }),
                    });
                }
            }
        } catch (emailError) {
            console.error('Error sending booking email:', emailError);
        }

        return NextResponse.json(booking, { status: 201 });
    } catch (error) {
        console.error('Booking error:', error);
        return NextResponse.json(
            { error: 'Error al crear la reserva' },
            { status: 500 }
        );
    }
}

export async function GET(req: Request) {
    try {
        const session = await auth();

        if (!session || !session.user) {
            return NextResponse.json(
                { error: 'No autorizado' },
                { status: 401 }
            );
        }

        // Get all bookings for the logged-in user (as student)
        const bookings = await prisma.booking.findMany({
            where: { studentId: session.user.id },
            include: {
                instructor: {
                    include: {
                        user: {
                            select: {
                                firstName: true,
                                lastName: true,
                                profileImageUrl: true,
                                email: true,
                            },
                        },
                    },
                },
                location: {
                    select: {
                        id: true,
                        name: true,
                        city: true,
                        address: true,
                    },
                },
                payment: {
                    select: {
                        id: true,
                        status: true,
                        amount: true,
                    },
                },
                review: {
                    select: {
                        id: true,
                        rating: true,
                    },
                },
            },
            orderBy: {
                bookingDate: 'desc',
            },
        });

        return NextResponse.json(bookings);
    } catch (error) {
        console.error('Get bookings error:', error);
        return NextResponse.json(
            { error: 'Error al obtener reservas' },
            { status: 500 }
        );
    }
}
