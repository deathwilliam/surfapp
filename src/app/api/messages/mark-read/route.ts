import { NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { auth } from '@/lib/auth';
import { z } from 'zod';

export async function POST(request: Request) {
    const session = await auth();
    if (!session?.user?.id) {
        return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    try {
        const body = await request.json().catch(() => null);
        const parsed = z.string().uuid().safeParse(body?.bookingId);

        if (!parsed.success) {
            return NextResponse.json({ error: 'Booking ID inválido' }, { status: 400 });
        }
        const bookingId = parsed.data;

        // Update all unread messages in this booking sent to the current user
        const result = await prisma.message.updateMany({
            where: {
                bookingId: bookingId,
                receiverId: session.user.id,
                isRead: false,
            },
            data: {
                isRead: true,
                readAt: new Date(),
            },
        });

        return NextResponse.json({ count: result.count });
    } catch (error) {
        console.error('Error marking messages as read:', error);
        return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
    }
}
