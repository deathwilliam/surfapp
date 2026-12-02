import { auth } from '@/lib/auth';
import prisma from '@/lib/prisma';
import { redirect } from 'next/navigation';
import { ProfileForm } from '@/components/instructor/ProfileForm';
import { Separator } from '@/components/ui/separator';
import { T } from '@/components/ui/T';

export default async function InstructorProfilePage() {
    const session = await auth();

    if (!session || !session.user || session.user.userType !== 'instructor') {
        redirect('/login');
    }

    const instructor = await prisma.user.findUnique({
        where: { id: session.user.id },
        include: {
            instructorProfile: true,
        },
    });

    if (!instructor || !instructor.instructorProfile) {
        return <div><T k="instructorProfileError" /></div>;
    }

    const locations = await prisma.location.findMany({
        select: { id: true, name: true },
    });

    const initialData = {
        bio: instructor.instructorProfile.bio || '',
        experienceYears: instructor.instructorProfile.experienceYears || 0,
        hourlyRate: instructor.instructorProfile.hourlyRate ? Number(instructor.instructorProfile.hourlyRate) : 0,
        specialties: Array.isArray(instructor.instructorProfile.specialties) ? (instructor.instructorProfile.specialties as string[]) : [],
        levels: instructor.instructorProfile.levels,
        locations: [], // Locations are managed through availability, not profile
    };

    return (
        <div className="space-y-6">
            <div>
                <h1 className="text-2xl font-bold text-foreground"><T k="instructorProfileTitle" /></h1>
                <p className="text-sm text-muted-foreground">
                    <T k="instructorProfileDesc" />
                </p>
            </div>
            <Separator />
            <div className="rounded-xl border border-border bg-card p-6 shadow-sm">
                <ProfileForm initialData={initialData} availableLocations={locations} />
            </div>
        </div>
    );
}

