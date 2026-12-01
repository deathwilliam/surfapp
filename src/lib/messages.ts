import type { Prisma } from '@prisma/client';

// "Clear chat" hides messages for the user who clears them; the other
// participant keeps the full conversation (meeting points, schedule changes,
// evidence in disputes). Rows are never deleted by users.

/** Messages the given user has not hidden. */
export function visibleMessagesFor(userId: string): Prisma.MessageWhereInput {
    return {
        NOT: [
            { senderId: userId, hiddenBySenderAt: { not: null } },
            { receiverId: userId, hiddenByReceiverAt: { not: null } },
        ],
    };
}

/** Hide, for `userId` only, every message matching `where` (e.g. a booking). */
export async function hideMessagesFor(
    tx: Prisma.TransactionClient,
    userId: string,
    where: Prisma.MessageWhereInput = {}
): Promise<number> {
    const now = new Date();
    const [sent, received] = await Promise.all([
        tx.message.updateMany({
            where: { ...where, senderId: userId, hiddenBySenderAt: null },
            data: { hiddenBySenderAt: now },
        }),
        tx.message.updateMany({
            where: { ...where, receiverId: userId, hiddenByReceiverAt: null },
            data: { hiddenByReceiverAt: now },
        }),
    ]);
    return sent.count + received.count;
}
