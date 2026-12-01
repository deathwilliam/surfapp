import prisma from '@/lib/prisma';
import { Prisma, UserType } from '@prisma/client';

export function isUserType(value: string): value is UserType {
    return Object.values(UserType).some(role => role === value);
}

// Call only after authorizing the request as admin.
export async function getAdminUsers({ userType, search }: { userType?: UserType; search?: string | null } = {}) {
    const where: Prisma.UserWhereInput = {};

    if (userType) {
        where.userType = userType;
    }

    if (search) {
        where.OR = [
            { email: { contains: search, mode: 'insensitive' } },
            { firstName: { contains: search, mode: 'insensitive' } },
            { lastName: { contains: search, mode: 'insensitive' } },
        ];
    }

    return prisma.user.findMany({
        where,
        select: {
            id: true,
            email: true,
            firstName: true,
            lastName: true,
            profileImageUrl: true,
            userType: true,
            createdAt: true,
            instructorProfile: {
                select: {
                    id: true,
                    experienceYears: true,
                    certifications: true,
                    isVerified: true,
                    averageRating: true,
                    totalReviews: true,
                },
            },
            _count: {
                select: {
                    bookingsAsStudent: true,
                },
            },
        },
        orderBy: { createdAt: 'desc' },
        take: 100,
    });

}

export type AdminUser = Awaited<ReturnType<typeof getAdminUsers>>[number];
