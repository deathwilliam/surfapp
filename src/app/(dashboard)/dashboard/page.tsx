import { auth } from '@/lib/auth';
import { redirect } from 'next/navigation';

// /dashboard has no content of its own: send each role to its dashboard.
// Several pages redirect here, so it must exist.
export default async function DashboardIndexPage() {
    const session = await auth();

    switch (session?.user?.userType) {
        case 'admin':
            redirect('/dashboard/admin');
        case 'instructor':
            redirect('/dashboard/instructor');
        case 'student':
            redirect('/dashboard/student');
        default:
            redirect('/login?callbackUrl=/dashboard');
    }
}
