import { auth } from '@/lib/auth';
import { NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { z } from 'zod';
import { BookingStatus, Prisma } from '@prisma/client';

const reviewSchema = z.object({
    bookingId: z.string().uuid(),
    rating: z.number().int().min(1).max(5),
    comment: z.string().trim().max(2000).optional(),
});

export async function POST(request: Request) {
    try {
        const session = await auth();
        if (!session?.user) {
            return NextResponse.json({ error: 'No autorizado' }, { status: 401 });
        }

        const body = await request.json();
        const validation = reviewSchema.safeParse(body);

        if (!validation.success) {
            return NextResponse.json({ error: validation.error.issues }, { status: 400 });
        }

        const { bookingId, rating, comment } = validation.data;

        // Verify booking eligibility
        const booking = await prisma.booking.findUnique({
            where: { id: bookingId },
            include: {
                review: true,
            },
        });

        if (!booking) {
            return NextResponse.json({ error: 'Reserva no encontrada' }, { status: 404 });
        }

        if (booking.studentId !== session.user.id) {
            return NextResponse.json({ error: 'No autorizado' }, { status: 403 });
        }

        if (booking.status !== BookingStatus.completed) {
            return NextResponse.json(
                { error: 'Solo se pueden calificar reservas completadas' },
                { status: 400 }
            );
        }

        if (booking.review) {
            return NextResponse.json(
                { error: 'Ya has calificado esta reserva' },
                { status: 400 }
            );
        }

        // Transaction: Create review AND update instructor stats
        const result = await prisma.$transaction(async (tx) => {
            // 1. Create Review
            const review = await tx.review.create({
                data: {
                    bookingId,
                    studentId: session.user.id!,
                    instructorId: booking.instructorId,
                    rating,
                    comment,
                },
            });

            // 2. Recalculate Instructor Stats. Lock the profile row first so two
            // concurrent reviews for the same instructor serialize here and the
            // second one sees the first (otherwise one average overwrites the other).
            await tx.$queryRaw`SELECT id FROM instructor_profiles WHERE id = ${booking.instructorId}::uuid FOR UPDATE`;
            const stats = await tx.review.aggregate({
                where: { instructorId: booking.instructorId },
                _avg: { rating: true },
                _count: { _all: true },
            });

            const totalReviews = stats._count._all;
            const averageRating = stats._avg.rating ?? 0;

            // 3. Update Instructor Profile
            await tx.instructorProfile.update({
                where: { id: booking.instructorId },
                data: {
                    totalReviews,
                    averageRating,
                },
            });

            return review;
        });

        return NextResponse.json(result);
    } catch (error) {
        // Two concurrent submissions for the same booking: unique bookingId.
        if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
            return NextResponse.json({ error: 'Ya has calificado esta reserva' }, { status: 409 });
        }
        console.error('Error creating review:', error);
        return NextResponse.json({ error: 'Error interno' }, { status: 500 });
    }
}
