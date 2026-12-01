import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { isStudentLevel } from '@/lib/student-levels';
import { UserType, type Prisma } from '@prisma/client';

export async function GET(request: NextRequest) {
    try {
        const searchParams = request.nextUrl.searchParams;
        const locationId = searchParams.get('locationId');
        const minPrice = searchParams.get('minPrice');
        const maxPrice = searchParams.get('maxPrice');
        const level = searchParams.get('level');

        // Filters apply to the 1-1 instructorProfile relation through `is`.
        // Only admin-verified instructors are public.
        const profileWhere: Prisma.InstructorProfileWhereInput = { isVerified: true };

        if (locationId) {
            profileWhere.availability = { some: { locationId } };
        }

        if (minPrice || maxPrice) {
            profileWhere.hourlyRate = {
                ...(minPrice && { gte: parseFloat(minPrice) }),
                ...(maxPrice && { lte: parseFloat(maxPrice) }),
            };
        }

        if (level && isStudentLevel(level)) {
            profileWhere.levels = { has: level };
        }

        const where = {
            userType: UserType.instructor,
            deletedAt: null,
            instructorProfile: { is: profileWhere },
        };

        const instructors = await prisma.user.findMany({
            where,
            select: {
                id: true,
                firstName: true,
                lastName: true,
                profileImageUrl: true,
                instructorProfile: {
                    select: {
                        bio: true,
                        hourlyRate: true,
                        experienceYears: true,
                        averageRating: true,
                        totalReviews: true,
                        specialties: true,
                    },
                },
            },
        });

        // Transform data for frontend
        const formattedInstructors = instructors.map((instructor) => ({
            id: instructor.id,
            name: `${instructor.firstName} ${instructor.lastName}`,
            image: instructor.profileImageUrl,
            bio: instructor.instructorProfile?.bio,
            hourlyRate: Number(instructor.instructorProfile?.hourlyRate) || 0,
            rating: Number(instructor.instructorProfile?.averageRating) || 0,
            reviewCount: instructor.instructorProfile?.totalReviews || 0,
            specialties: (instructor.instructorProfile?.specialties as string[]) || [],
            locations: [],
        }));

        return NextResponse.json(formattedInstructors);
    } catch (error) {
        console.error('Error fetching instructors:', error);
        return NextResponse.json(
            { error: 'Error al buscar instructores' },
            { status: 500 }
        );
    }
}
