import { NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { auth } from '@/lib/auth';
import { hideMessagesFor } from '@/lib/messages';
import { z } from 'zod';

// Hides one conversation for the current user only (the other participant
// keeps it). It used to hard-delete the messages for both sides.
export async function DELETE(request: Request) {
    const session = await auth();
    if (!session?.user?.id) {
        return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    const userId = session.user.id;

    try {
        const { searchParams } = new URL(request.url);
        const bookingId = z.string().uuid().safeParse(searchParams.get('bookingId'));

        if (!bookingId.success) {
            return NextResponse.json({ error: 'Booking ID inválido' }, { status: 400 });
        }

        const booking = await prisma.booking.findUnique({
            where: { id: bookingId.data },
            select: { studentId: true, instructor: { select: { userId: true } } },
        });

        if (!booking) {
            return NextResponse.json({ error: 'Booking not found' }, { status: 404 });
        }

        if (booking.studentId !== userId && booking.instructor.userId !== userId) {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 403 });
        }

        const count = await prisma.$transaction((tx) =>
            hideMessagesFor(tx, userId, { bookingId: bookingId.data })
        );

        return NextResponse.json({ success: true, count });
    } catch (error) {
        console.error('Error clearing messages:', error);
        return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
    }
}
