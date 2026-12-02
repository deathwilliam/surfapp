import prisma from '@/lib/prisma';
import { notFound } from 'next/navigation';
import Link from 'next/link';
import { CalendarX } from 'lucide-react';
import { hasSlotStarted, todayInSV } from '@/lib/dates';
import { InstructorHeader } from '@/components/instructor/InstructorHeader';
import { BookingWidget } from '@/components/instructor/BookingWidget';
import { Separator } from '@/components/ui/separator';
import { ReviewList } from '@/components/reviews/ReviewList';
import { Button } from '@/components/ui/button';
import { T } from '@/components/ui/T';

interface PageProps {
    params: Promise<{ id: string }>;
}

export default async function InstructorProfilePage({ params }: PageProps) {
    // Await params for Next.js 15 compatibility
    const { id } = await params;

    // Fetch instructor data
    const user = await prisma.user.findUnique({
        where: { id },
        include: {
            instructorProfile: true,
        },
    });

    if (!user || !user.instructorProfile) {
        notFound();
    }

    // Fetch availability
    const availabilitySlots = await prisma.instructorAvailability.findMany({
        where: {
            instructorId: user.instructorProfile.id,
            date: {
                gte: todayInSV(),
            },
        },
        include: { location: { select: { name: true } } },
        orderBy: [{ date: 'asc' }, { startTime: 'asc' }],
        take: 60,
    });

    // Slots a student can actually book right now.
    const openSlots = availabilitySlots.filter(
        (slot) => slot.isAvailable && slot.currentBookings < slot.maxStudents && !hasSlotStarted(slot.date, slot.startTime)
    );



    // Fetch reviews
    const reviews = await prisma.review.findMany({
        where: {
            instructorId: user.instructorProfile.id,
            isVisible: true,
        },
        include: {
            student: {
                select: {
                    firstName: true,
                    lastName: true,
                    profileImageUrl: true,
                },
            },
        },
        orderBy: {
            createdAt: 'desc',
        },
        take: 10,
    });
    // Seeded profiles carry averageRating/totalReviews with no review rows
    // behind them ("Reseñas (52)" over "no reviews yet"): count real ones.
    const realReviewCount = await prisma.review.count({
        where: { instructorId: user.instructorProfile.id, isVisible: true },
    });

    // Prepare instructor data
    const instructor = {
        id: user.id,
        name: `${user.firstName} ${user.lastName}`,
        image: user.profileImageUrl,
        bio: user.instructorProfile.bio,
        experienceYears: user.instructorProfile.experienceYears,
        hourlyRate: Number(user.instructorProfile.hourlyRate),
        // averageRating is recomputed from real reviews when one is created.
        rating: realReviewCount > 0 ? Number(user.instructorProfile.averageRating) : null,
        reviewCount: realReviewCount,
        specialties: Array.isArray(user.instructorProfile.specialties)
            ? (user.instructorProfile.specialties as string[])
            : [],
        isVerified: user.instructorProfile.isVerified,
        // Beaches of the upcoming open slots (was hard-coded for everyone).
        locations: [...new Set(openSlots.map((slot) => slot.location.name))].sort(),
    };

    // Prepare availability data
    const availability = openSlots.map((slot) => ({
        id: slot.id,
        date: slot.date,
        startTime: slot.startTime,
        endTime: slot.endTime,
        isAvailable: slot.isAvailable,
        maxStudents: slot.maxStudents,
        currentBookings: slot.currentBookings,
    }));

    return (
        <div className="bg-background py-8">
            <div className="container">
                <InstructorHeader instructor={instructor} />
            </div>

            <Separator className="container my-8" />

            <div className="container grid gap-8 lg:grid-cols-3">
                <div className="lg:col-span-2 space-y-8">
                    <section>
                        <h2 className="mb-4 font-heading text-2xl font-bold text-primary"><T k="aboutMe" /></h2>
                        <p className="text-muted-foreground whitespace-pre-line">
                            {instructor.bio || <T k="noBioYet" />}
                        </p>
                    </section>

                    <section>
                        <h2 className="mb-4 font-heading text-2xl font-bold text-primary"><T k="experienceTitle" /></h2>
                        <div className="rounded-lg border border-border bg-card p-6 shadow-sm">
                            <div className="grid gap-4 sm:grid-cols-2">
                                <div>
                                    <p className="text-sm font-medium text-muted-foreground">
                                        <T k="yearsOfExperience" />
                                    </p>
                                    <p className="text-lg font-semibold">
                                        {instructor.experienceYears || 0} <T k="yearsUnit" />
                                    </p>
                                </div>
                                <div>
                                    <p className="text-sm font-medium text-muted-foreground">
                                        <T k="pricePerHourLabel" />
                                    </p>
                                    <p className="text-lg font-semibold">
                                        ${instructor.hourlyRate}
                                    </p>
                                </div>
                            </div>
                        </div>
                    </section>

                    <section>
                        <h2 className="mb-4 font-heading text-2xl font-bold text-primary">
                            <T k="reviewsTitle" /> ({instructor.reviewCount})
                        </h2>
                        <div className="rounded-lg border border-border bg-card p-6 shadow-sm">
                            <ReviewList reviews={reviews} />
                        </div>
                    </section>
                </div>

                <div className="lg:col-span-1">
                    <div className="sticky top-24">
                        <h2 className="mb-4 font-heading text-xl font-bold text-primary">
                            <T k="bookAClass" />
                        </h2>
                        {availability.length > 0 ? (
                            <BookingWidget slots={availability} instructor={instructor} />
                        ) : (
                            <div className="rounded-lg border border-dashed border-border bg-card p-6 text-center">
                                <CalendarX className="mx-auto h-8 w-8 text-muted-foreground" aria-hidden="true" />
                                <p className="mt-3 font-medium text-foreground"><T k="noSlotsProfileTitle" /></p>
                                <p className="mt-1 text-sm text-muted-foreground"><T k="noSlotsProfileHint" /></p>
                                <Button asChild variant="outline" className="mt-4">
                                    <Link href="/search"><T k="findOtherInstructor" /></Link>
                                </Button>
                            </div>
                        )}
                    </div>
                </div>
            </div>
        </div>
    );
}
