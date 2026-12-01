import { NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { auth } from '@/lib/auth';
import { hideMessagesFor } from '@/lib/messages';

// Hides all of the current user's conversations for that user only. It used
// to hard-delete every message they had sent or received, for both sides.
export async function DELETE() {
    const session = await auth();
    if (!session?.user?.id) {
        return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    const userId = session.user.id;

    try {
        const count = await prisma.$transaction((tx) => hideMessagesFor(tx, userId));
        return NextResponse.json({ success: true, count });
    } catch (error) {
        console.error('Error clearing all messages:', error);
        return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
    }
}
