import { Suspense } from 'react';
import Image from 'next/image';
import prisma from '@/lib/prisma';
import { isStudentLevel } from '@/lib/student-levels';
import { hasSlotStarted, todayInSV } from '@/lib/dates';
import { SearchFilters } from '@/components/search/SearchFilters';
import { InstructorCard, type InstructorCardData } from '@/components/search/InstructorCard';
import { T } from '@/components/ui/T';
import { Waves } from 'lucide-react';
import { Prisma } from '@prisma/client';

// Fetch locations for filters
async function getLocations() {
    return await prisma.location.findMany({
        where: { isActive: true },
        select: { id: true, name: true },
        orderBy: { name: 'asc' },
    });
}

// Fetch instructors based on filters
async function getInstructors(searchParams: {
    locationId?: string;
    minPrice?: string;
    maxPrice?: string;
    level?: string;
}): Promise<InstructorCardData[]> {
    const { locationId, minPrice, maxPrice, level } = searchParams;

    // Build where clause for InstructorProfile.
    // Only admin-verified instructors are listed (and bookable).
    const where: Prisma.InstructorProfileWhereInput = { isVerified: true, user: { deletedAt: null } };

    if (locationId && locationId !== 'all') {
        where.availability = {
            some: {
                locationId: locationId,
            },
        };
    }

    if (minPrice || maxPrice) {
        where.hourlyRate = {
            ...(minPrice && { gte: parseFloat(minPrice) }),
            ...(maxPrice && { lte: parseFloat(maxPrice) }),
        };
    }

    if (level && level !== 'all' && isStudentLevel(level)) {
        where.levels = {
            has: level,
        };
    }

    const profiles = await prisma.instructorProfile.findMany({
        where,
        select: {
            id: true,
            bio: true,
            hourlyRate: true,
            averageRating: true,
            specialties: true,
            user: {
                select: {
                    id: true,
                    firstName: true,
                    lastName: true,
                    profileImageUrl: true,
                },
            },
            // Upcoming open slots: real beaches and real bookability, instead
            // of the hard-coded "El Salvador" every card used to show.
            availability: {
                where: { date: { gte: todayInSV() }, isAvailable: true },
                select: {
                    date: true,
                    startTime: true,
                    currentBookings: true,
                    maxStudents: true,
                    location: { select: { name: true } },
                },
            },
            // Seeded profiles carry averageRating/totalReviews with no review
            // rows behind them; only visible reviews count.
            _count: { select: { reviews: { where: { isVisible: true } } } },
        },
    });

    const instructors = profiles.map((profile) => {
        const openSlots = profile.availability.filter(
            (slot) => slot.currentBookings < slot.maxStudents && !hasSlotStarted(slot.date, slot.startTime)
        );
        const reviewCount = profile._count.reviews;
        return {
            id: profile.user.id,
            name: `${profile.user.firstName} ${profile.user.lastName}`,
            image: profile.user.profileImageUrl,
            bio: profile.bio || '',
            hourlyRate: Number(profile.hourlyRate) || 0,
            // averageRating is recomputed from real reviews when one is created.
            rating: reviewCount > 0 ? Number(profile.averageRating) || 0 : null,
            reviewCount,
            specialties: (profile.specialties as string[]) || [],
            locations: [...new Set(openSlots.map((slot) => slot.location.name))].sort(),
            openSlots: openSlots.length,
        };
    });

    // Bookable instructors first, then by rating.
    return instructors.sort(
        (a, b) => Number(b.openSlots > 0) - Number(a.openSlots > 0) || (b.rating ?? 0) - (a.rating ?? 0)
    );
}

export default async function SearchPage(props: {
    searchParams: Promise<{ [key: string]: string | undefined }>;
}) {
    const searchParams = await props.searchParams;
    const [locations, instructors] = await Promise.all([getLocations(), getInstructors(searchParams)]);

    return (
        <div className="bg-background">
            <section className="relative isolate overflow-hidden text-primary-foreground">
                <Image
                    src="/images/beaches/el-tunco.png"
                    alt=""
                    fill
                    priority
                    sizes="100vw"
                    className="-z-20 object-cover"
                />
                <div className="absolute inset-0 -z-10 bg-brand-hero" />
                <div className="container py-12 md:py-16">
                    <h1 className="font-heading text-3xl font-bold md:text-5xl">
                        <T k="searchTitle" />
                    </h1>
                    <p className="mt-3 max-w-2xl text-base text-primary-foreground/90 md:text-lg">
                        <T k="searchSubtitle" />
                    </p>
                    <p className="mt-6 inline-flex items-center gap-2 rounded-full bg-primary-foreground/15 px-3 py-1 text-sm">
                        <Waves className="h-4 w-4" aria-hidden="true" />
                        {instructors.length}{' '}
                        <T k={instructors.length === 1 ? 'instructorsFoundOne' : 'instructorsFoundMany'} />
                    </p>
                </div>
            </section>

            <div className="container py-8 md:py-10">
                <div className="grid gap-8 lg:grid-cols-4">
                    <aside className="lg:col-span-1">
                        <Suspense fallback={<div className="h-80 animate-pulse rounded-lg bg-muted" />}>
                            <SearchFilters locations={locations} />
                        </Suspense>
                    </aside>

                    <div className="lg:col-span-3">
                        {instructors.length > 0 ? (
                            <div className="grid gap-6 md:grid-cols-2 xl:grid-cols-3">
                                {instructors.map((instructor) => (
                                    <InstructorCard key={instructor.id} instructor={instructor} />
                                ))}
                            </div>
                        ) : (
                            <div className="flex min-h-64 flex-col items-center justify-center rounded-lg border border-dashed border-border bg-card p-8 text-center">
                                <Waves className="h-10 w-10 text-secondary" aria-hidden="true" />
                                <h2 className="mt-4 text-lg font-semibold text-foreground">
                                    <T k="noInstructorsTitle" />
                                </h2>
                                <p className="mt-1 text-muted-foreground">
                                    <T k="noInstructorsHint" />
                                </p>
                            </div>
                        )}
                    </div>
                </div>
            </div>
        </div>
    );
}
