import { auth } from '@/lib/auth';
import prisma from '@/lib/prisma';
import { isPastSlot } from '@/lib/dates';
import { BookingStatus, Prisma } from '@prisma/client';
import { NextResponse } from 'next/server';
import { z } from 'zod';

const HH_MM = /^([01]\d|2[0-3]):[0-5]\d$/;
const MAX_SLOTS_PER_REQUEST = 20;

const createSlotsSchema = z.object({
    date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Fecha inválida (YYYY-MM-DD)'),
    locationId: z.string().uuid(),
    maxStudents: z.number().int().min(1).max(20).optional(),
    timeSlots: z
        .array(
            z
                .object({
                    startTime: z.string().regex(HH_MM, 'Hora inválida (HH:mm)'),
                    endTime: z.string().regex(HH_MM, 'Hora inválida (HH:mm)'),
                })
                .refine((s) => s.endTime > s.startTime, {
                    message: 'La hora de fin debe ser posterior a la de inicio',
                })
        )
        .min(1)
        .max(MAX_SLOTS_PER_REQUEST),
});

const rangeSchema = z.object({
    start: z.coerce.date(),
    end: z.coerce.date(),
});

class OverlapError extends Error {}

// @db.Date / @db.Time columns hold Salvadoran calendar values wrapped in UTC
// (see src/lib/dates.ts). Build them explicitly in UTC so the stored clock
// does not depend on the server's timezone.
function slotDate(date: string): Date {
    return new Date(`${date}T00:00:00.000Z`);
}

function slotTime(hhmm: string): Date {
    const [h, m] = hhmm.split(':').map(Number);
    return new Date(Date.UTC(1970, 0, 1, h, m, 0));
}

function minutesOf(time: Date): number {
    return time.getUTCHours() * 60 + time.getUTCMinutes();
}

async function getInstructorProfileId(): Promise<string | NextResponse> {
    const session = await auth();
    if (!session || !session.user || session.user.userType !== 'instructor') {
        return NextResponse.json({ error: 'No autorizado' }, { status: 401 });
    }
    const profile = await prisma.instructorProfile.findUnique({
        where: { userId: session.user.id },
        select: { id: true },
    });
    if (!profile) {
        return NextResponse.json({ error: 'Perfil no encontrado' }, { status: 404 });
    }
    return profile.id;
}

export async function GET(req: Request) {
    try {
        const profileId = await getInstructorProfileId();
        if (profileId instanceof NextResponse) return profileId;

        const { searchParams } = new URL(req.url);
        const range = rangeSchema.safeParse({
            start: searchParams.get('start') ?? undefined,
            end: searchParams.get('end') ?? undefined,
        });
        if (!range.success || Number.isNaN(range.data.start.getTime()) || Number.isNaN(range.data.end.getTime())) {
            return NextResponse.json(
                { error: 'Se requieren fechas de inicio y fin válidas' },
                { status: 400 }
            );
        }

        const slots = await prisma.instructorAvailability.findMany({
            where: {
                instructorId: profileId,
                date: {
                    gte: range.data.start,
                    lte: range.data.end,
                },
            },
            include: {
                location: {
                    select: { id: true, name: true },
                },
            },
            orderBy: [{ date: 'asc' }, { startTime: 'asc' }],
        });

        return NextResponse.json(slots);
    } catch (error) {
        console.error('Error fetching availability:', error);
        return NextResponse.json(
            { error: 'Error al obtener disponibilidad' },
            { status: 500 }
        );
    }
}

export async function POST(req: Request) {
    try {
        const profileId = await getInstructorProfileId();
        if (profileId instanceof NextResponse) return profileId;

        const body = await req.json();
        const result = createSlotsSchema.safeParse(body);

        if (!result.success) {
            return NextResponse.json(
                { error: 'Datos inválidos', details: result.error.flatten() },
                { status: 400 }
            );
        }

        const { date, locationId, timeSlots, maxStudents = 1 } = result.data;
        const baseDate = slotDate(date);

        if (isPastSlot(baseDate)) {
            return NextResponse.json({ error: 'No puedes crear horarios en fechas pasadas' }, { status: 400 });
        }

        const location = await prisma.location.findUnique({
            where: { id: locationId },
            select: { isActive: true },
        });
        if (!location || !location.isActive) {
            return NextResponse.json({ error: 'Ubicación no disponible' }, { status: 400 });
        }

        const newSlots = timeSlots
            .map((s) => ({ startTime: slotTime(s.startTime), endTime: slotTime(s.endTime) }))
            .sort((a, b) => a.startTime.getTime() - b.startTime.getTime());

        // The request itself must not contain overlapping ranges.
        for (let i = 1; i < newSlots.length; i++) {
            if (minutesOf(newSlots[i].startTime) < minutesOf(newSlots[i - 1].endTime)) {
                return NextResponse.json({ error: 'Los horarios enviados se traslapan entre sí' }, { status: 400 });
            }
        }

        const createdSlots = await prisma
            .$transaction(
                async (tx) => {
                    // An instructor cannot be in two lessons at once, at any beach.
                    const existing = await tx.instructorAvailability.findMany({
                        where: { instructorId: profileId, date: baseDate },
                        select: { startTime: true, endTime: true },
                    });
                    const overlaps = newSlots.some((n) =>
                        existing.some(
                            (e) =>
                                minutesOf(e.startTime) < minutesOf(n.endTime) &&
                                minutesOf(n.startTime) < minutesOf(e.endTime)
                        )
                    );
                    if (overlaps) throw new OverlapError();

                    return Promise.all(
                        newSlots.map((s) =>
                            tx.instructorAvailability.create({
                                data: {
                                    instructorId: profileId,
                                    locationId,
                                    date: baseDate,
                                    startTime: s.startTime,
                                    endTime: s.endTime,
                                    maxStudents,
                                    isAvailable: true,
                                },
                            })
                        )
                    );
                },
                // Serializable: two concurrent requests cannot both pass the overlap check.
                { isolationLevel: Prisma.TransactionIsolationLevel.Serializable }
            )
            .catch((err) => {
                if (err instanceof OverlapError) return 'overlap' as const;
                if (err instanceof Prisma.PrismaClientKnownRequestError && (err.code === 'P2034' || err.code === 'P2002')) {
                    return 'overlap' as const;
                }
                throw err;
            });

        if (createdSlots === 'overlap') {
            return NextResponse.json(
                { error: 'Ya tienes un horario que se traslapa con alguno de estos' },
                { status: 409 }
            );
        }

        return NextResponse.json(createdSlots);
    } catch (error) {
        console.error('Error creating availability:', error);
        return NextResponse.json(
            { error: 'Error al crear disponibilidad' },
            { status: 500 }
        );
    }
}

export async function DELETE(req: Request) {
    try {
        const profileId = await getInstructorProfileId();
        if (profileId instanceof NextResponse) return profileId;

        const { searchParams } = new URL(req.url);
        const id = z.string().uuid().safeParse(searchParams.get('id'));

        if (!id.success) {
            return NextResponse.json(
                { error: 'ID de slot inválido' },
                { status: 400 }
            );
        }

        const slot = await prisma.instructorAvailability.findUnique({
            where: { id: id.data },
            select: { instructorId: true },
        });

        if (!slot) {
            return NextResponse.json({ error: 'Slot no encontrado' }, { status: 404 });
        }

        if (slot.instructorId !== profileId) {
            return NextResponse.json({ error: 'No autorizado' }, { status: 403 });
        }

        // A slot with any active booking cannot be deleted (also when it still
        // has free seats): the booking would lose its slot and seat count.
        const activeBookings = await prisma.booking.count({
            where: {
                availabilityId: id.data,
                status: { in: [BookingStatus.pending, BookingStatus.confirmed] },
            },
        });
        const deleted =
            activeBookings === 0
                ? await prisma.instructorAvailability.deleteMany({
                      where: { id: id.data, currentBookings: 0 },
                  })
                : { count: 0 };

        if (deleted.count === 0) {
            return NextResponse.json(
                { error: 'No se puede eliminar un horario con reservas activas' },
                { status: 409 }
            );
        }

        return NextResponse.json({ success: true });
    } catch (error) {
        console.error('Error deleting availability:', error);
        return NextResponse.json(
            { error: 'Error al eliminar disponibilidad' },
            { status: 500 }
        );
    }
}
