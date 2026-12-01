import { NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { auth } from '@/lib/auth';
import { LIMITS, rateLimit, tooManyRequests } from '@/lib/rate-limit';
import { visibleMessagesFor } from '@/lib/messages';
import { z } from 'zod';

const MAX_MESSAGE_LENGTH = 2000;

const sendSchema = z.object({
    bookingId: z.string().uuid(),
    messageText: z
        .string()
        .trim()
        .min(1, 'El mensaje está vacío')
        .max(MAX_MESSAGE_LENGTH, `El mensaje no puede superar ${MAX_MESSAGE_LENGTH} caracteres`),
});

export async function GET(request: Request) {
    const session = await auth();
    if (!session?.user?.id) {
        return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const parsedId = z.string().uuid().safeParse(searchParams.get('bookingId'));

    if (!parsedId.success) {
        return NextResponse.json({ error: 'Booking ID inválido' }, { status: 400 });
    }
    const bookingId = parsedId.data;

    try {
        // Verify user is part of the booking
        const booking = await prisma.booking.findUnique({
            where: { id: bookingId },
            select: { studentId: true, instructor: { select: { userId: true } } },
        });

        if (!booking) {
            return NextResponse.json({ error: 'Booking not found' }, { status: 404 });
        }

        const isStudent = booking.studentId === session.user.id;
        const isInstructor = booking.instructor.userId === session.user.id;

        if (!isStudent && !isInstructor) {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 403 });
        }

        const messages = await prisma.message.findMany({
            where: { bookingId, ...visibleMessagesFor(session.user.id) },
            orderBy: { createdAt: 'asc' },
            include: {
                sender: {
                    select: {
                        id: true,
                        firstName: true,
                        lastName: true,
                        profileImageUrl: true,
                    },
                },
            },
        });

        return NextResponse.json(messages);
    } catch (error) {
        console.error('Error fetching messages:', error);
        return NextResponse.json(
            { error: 'Failed to fetch messages' },
            { status: 500 }
        );
    }
}

export async function POST(request: Request) {
    const session = await auth();
    if (!session?.user?.id) {
        return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const limited = await rateLimit(
        `messages:user:${session.user.id}`,
        LIMITS.messagesPerUser.limit,
        LIMITS.messagesPerUser.window
    );
    if (!limited.ok) {
        return tooManyRequests(limited, 'Estás enviando mensajes demasiado rápido.');
    }

    try {
        const parsed = sendSchema.safeParse(await request.json().catch(() => null));
        if (!parsed.success) {
            return NextResponse.json(
                { error: parsed.error.issues[0]?.message ?? 'Datos inválidos' },
                { status: 400 }
            );
        }
        const { bookingId, messageText } = parsed.data;

        // Verify booking and determine receiver
        const booking = await prisma.booking.findUnique({
            where: { id: bookingId },
            select: { studentId: true, instructor: { select: { userId: true } } },
        });

        if (!booking) {
            return NextResponse.json({ error: 'Booking not found' }, { status: 404 });
        }

        let receiverId: string;

        if (booking.studentId === session.user.id) {
            // Sender is student, receiver is instructor
            receiverId = booking.instructor.userId;
        } else if (booking.instructor.userId === session.user.id) {
            // Sender is instructor, receiver is student
            receiverId = booking.studentId;
        } else {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 403 });
        }

        const message = await prisma.message.create({
            data: {
                bookingId,
                senderId: session.user.id,
                receiverId,
                messageText,
            },
            include: {
                sender: {
                    select: {
                        id: true,
                        firstName: true,
                        lastName: true,
                        profileImageUrl: true,
                    },
                },
            },
        });

        return NextResponse.json(message);
    } catch (error) {
        console.error('Error sending message:', error);
        return NextResponse.json(
            { error: 'Failed to send message' },
            { status: 500 }
        );
    }
}
