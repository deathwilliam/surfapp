import { auth } from '@/lib/auth';
import { redirect } from 'next/navigation';
import { AvailabilityManager } from '@/components/instructor/AvailabilityManager';
import { Separator } from '@/components/ui/separator';
import prisma from '@/lib/prisma';
import { T } from '@/components/ui/T';

export default async function AvailabilityPage() {
    const session = await auth();

    if (!session || !session.user || session.user.userType !== 'instructor') {
        redirect('/login');
    }

    const locations = await prisma.location.findMany({
        select: { id: true, name: true },
        orderBy: { name: 'asc' },
    });

    return (
        <div className="space-y-6">
            <div>
                <h1 className="text-2xl font-bold text-foreground"><T k="instructorAvailabilityTitle" /></h1>
                <p className="text-sm text-muted-foreground">
                    <T k="instructorAvailabilityDesc" />
                </p>
            </div>
            <Separator />
            <AvailabilityManager locations={locations} />
        </div>
    );
}
