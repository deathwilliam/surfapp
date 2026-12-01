'use server';

import { auth } from '@/lib/auth';
import prisma from '@/lib/prisma';
import { LocationFormData } from '@/components/admin/LocationForm';
import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { Prisma } from '@prisma/client';
import { z } from 'zod';

// Server actions are public HTTP endpoints: re-validate here, the form's
// client-side checks can be bypassed.
const locationSchema = z.object({
    name: z.string().trim().min(1).max(255),
    address: z.string().trim().min(1).max(1000),
    city: z.string().trim().min(1).max(100),
    state: z.string().trim().max(100).optional().nullable(),
    country: z.string().trim().min(1).max(100),
    latitude: z.coerce.number().finite().min(-90).max(90),
    longitude: z.coerce.number().finite().min(-180).max(180),
    description: z.string().trim().max(5000).optional().nullable(),
    imageUrl: z
        .union([z.literal(''), z.string().trim().url().refine((u) => u.startsWith('https://'), 'La imagen debe ser https://')])
        .optional()
        .nullable(),
    isActive: z.boolean(),
});

function parseLocation(data: LocationFormData) {
    const parsed = locationSchema.safeParse(data);
    if (!parsed.success) {
        throw new Error(parsed.error.issues.map((i) => `${i.path.join('.')}: ${i.message}`).join('; '));
    }
    const v = parsed.data;
    return {
        name: v.name,
        address: v.address,
        city: v.city,
        state: v.state || null,
        country: v.country,
        latitude: v.latitude,
        longitude: v.longitude,
        description: v.description || null,
        imageUrl: v.imageUrl || null,
        isActive: v.isActive,
    };
}

export async function createLocation(data: LocationFormData) {
    const session = await auth();
    if (session?.user?.userType !== 'admin') {
        throw new Error('Unauthorized');
    }

    await prisma.location.create({ data: parseLocation(data) });

    revalidatePath('/dashboard/admin/locations');
    redirect('/dashboard/admin/locations');
}

export async function updateLocation(id: string, data: LocationFormData) {
    const session = await auth();
    if (session?.user?.userType !== 'admin') {
        throw new Error('Unauthorized');
    }

    const values = parseLocation(data);
    try {
        await prisma.location.update({ where: { id }, data: values });
    } catch (error) {
        // Deleted by another admin meanwhile.
        if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2025') {
            throw new Error('La ubicación ya no existe');
        }
        throw error;
    }

    revalidatePath('/dashboard/admin/locations');
    revalidatePath(`/dashboard/admin/locations/${id}`);
    redirect('/dashboard/admin/locations');
}

export async function deleteLocation(id: string) {
    const session = await auth();
    if (session?.user?.userType !== 'admin') {
        throw new Error('Unauthorized');
    }

    // Check if location has dependencies (bookings, availability)
    const location = await prisma.location.findUnique({
        where: { id },
        include: {
            _count: {
                select: { availabilities: true, bookings: true },
            },
        },
    });

    if (!location) {
        throw new Error('Location not found');
    }

    try {
        if (location._count.availabilities > 0 || location._count.bookings > 0) {
            // Soft delete: Mark as inactive if there are dependencies
            await prisma.location.update({
                where: { id },
                data: { isActive: false },
            });
        } else {
            // Hard delete: Remove if no dependencies
            await prisma.location.delete({
                where: { id },
            });
        }
    } catch (error) {
        console.error("Error deleting/updating location:", error);
        throw new Error("Error al procesar la ubicación.");
    }

    revalidatePath('/dashboard/admin/locations');
}
