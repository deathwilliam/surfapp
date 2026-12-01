import { requireAdmin } from '@/lib/admin-middleware';
import prisma from '@/lib/prisma';
import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';

const bodySchema = z.object({ verified: z.boolean() });

// POST /api/admin/instructors/[id]/verify  (id = the instructor's user id)
// Body { verified: true } approves, { verified: false } rejects. The route
// used to ignore the body, so "Rechazar" verified the instructor.
export async function POST(
    request: NextRequest,
    { params }: { params: Promise<{ id: string }> }
) {
    const authError = await requireAdmin();
    if (authError) return authError;

    try {
        const { id } = await params;
        if (!z.string().uuid().safeParse(id).success) {
            return NextResponse.json({ error: 'ID inválido' }, { status: 400 });
        }

        const parsed = bodySchema.safeParse(await request.json().catch(() => null));
        if (!parsed.success) {
            return NextResponse.json({ error: 'Falta el campo verified (true/false)' }, { status: 400 });
        }
        const { verified } = parsed.data;

        const profile = await prisma.instructorProfile.findUnique({
            where: { userId: id },
            select: {
                id: true,
                isVerified: true,
                hourlyRate: true,
                bio: true,
                user: { select: { id: true, firstName: true, deletedAt: true } },
            },
        });

        if (!profile) {
            return NextResponse.json({ error: 'Instructor no encontrado' }, { status: 404 });
        }
        if (profile.user.deletedAt) {
            return NextResponse.json({ error: 'La cuenta del instructor fue eliminada' }, { status: 400 });
        }
        if (verified && (Number(profile.hourlyRate) <= 0 || !profile.bio?.trim())) {
            // Verified instructors are public and bookable: never at $0 or without a profile.
            return NextResponse.json(
                { error: 'El instructor debe completar su perfil (biografía y tarifa mayor a $0) antes de verificarlo' },
                { status: 400 }
            );
        }

        // Idempotent: repeating the same decision does not notify again.
        if (profile.isVerified === verified) {
            return NextResponse.json({ id: profile.id, isVerified: verified, unchanged: true });
        }

        const updated = await prisma.$transaction(async (tx) => {
            const result = await tx.instructorProfile.update({
                where: { id: profile.id },
                data: { isVerified: verified },
                select: { id: true, isVerified: true },
            });
            await tx.notification.create({
                data: {
                    userId: profile.user.id,
                    type: 'verification',
                    title: verified ? 'Perfil Verificado' : 'Verificación retirada',
                    message: verified
                        ? `¡Felicidades ${profile.user.firstName}! Tu perfil de instructor ha sido verificado.`
                        : `${profile.user.firstName}, tu perfil de instructor no está verificado. Revisa tu información o contacta al equipo.`,
                    relatedEntityType: 'instructor_profile',
                    relatedEntityId: profile.id,
                },
            });
            return result;
        });

        return NextResponse.json(updated);
    } catch (error) {
        console.error('Verify instructor error:', error);
        return NextResponse.json(
            { error: 'Error al verificar instructor' },
            { status: 500 }
        );
    }
}
