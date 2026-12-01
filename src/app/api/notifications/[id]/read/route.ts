import { auth } from '@/lib/auth';
import { z } from 'zod';
import prisma from '@/lib/prisma';
import { NextRequest, NextResponse } from 'next/server';

// PATCH /api/notifications/[id]/read - Mark notification as read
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

        if (!z.string().uuid().safeParse(id).success) {
            return NextResponse.json({ error: 'ID inválido' }, { status: 400 });
        }

        // updateMany scoped to the owner: a missing or foreign id is a 404,
        // not a Prisma P2025 surfacing as 500.
        const updated = await prisma.notification.updateMany({
            where: { id, userId: session.user.id },
            data: {
                isRead: true,
                readAt: new Date(),
            },
        });

        if (updated.count === 0) {
            return NextResponse.json({ error: 'Notificación no encontrada' }, { status: 404 });
        }

        return NextResponse.json({ id, isRead: true });
    } catch (error) {
        console.error('Mark notification as read error:', error);
        return NextResponse.json(
            { error: 'Error al marcar notificación como leída' },
            { status: 500 }
        );
    }
}
