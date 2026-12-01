import { auth } from '@/lib/auth';
import { redirect } from 'next/navigation';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Users, Calendar, DollarSign, Shield } from 'lucide-react';
import { getAdminStats } from '@/lib/admin/stats';
import { T } from '@/components/ui/T';

export default async function AdminDashboardPage() {
    const session = await auth();

    if (!session || !session.user || session.user.userType !== 'admin') {
        redirect('/login');
    }

    const stats = await getAdminStats();

    if (!stats) {
        return <div><T k="adminStatsError" /></div>;
    }

    return (
        <div className="space-y-6">
            <div>
                <h1 className="text-3xl font-bold tracking-tight"><T k="adminDashboardTitle" /></h1>
                <p className="text-muted-foreground">
                    <T k="adminDashboardSubtitle" />
                </p>
            </div>

            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
                <Card>
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                        <CardTitle className="text-sm font-medium"><T k="adminTotalUsers" /></CardTitle>
                        <Users className="h-4 w-4 text-muted-foreground" />
                    </CardHeader>
                    <CardContent>
                        <div className="text-2xl font-bold">{stats.totalUsers}</div>
                        <p className="text-xs text-muted-foreground">
                            {stats.totalStudents} <T k="adminStudentsCount" />, {stats.totalInstructors} <T k="adminInstructorsCount" />
                        </p>
                    </CardContent>
                </Card>
                <Card>
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                        <CardTitle className="text-sm font-medium"><T k="adminTotalBookings" /></CardTitle>
                        <Calendar className="h-4 w-4 text-muted-foreground" />
                    </CardHeader>
                    <CardContent>
                        <div className="text-2xl font-bold">{stats.totalBookings}</div>
                        <p className="text-xs text-muted-foreground">
                            {stats.completedBookings} <T k="adminCompletedCount" />
                        </p>
                    </CardContent>
                </Card>
                <Card>
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                        <CardTitle className="text-sm font-medium"><T k="adminTotalRevenue" /></CardTitle>
                        <DollarSign className="h-4 w-4 text-muted-foreground" />
                    </CardHeader>
                    <CardContent>
                        <div className="text-2xl font-bold">${stats.totalRevenue}</div>
                        <p className="text-xs text-muted-foreground">
                            <T k="adminFromCompletedBookings" />
                        </p>
                    </CardContent>
                </Card>
                <Card>
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                        <CardTitle className="text-sm font-medium"><T k="adminPendingInstructors" /></CardTitle>
                        <Shield className="h-4 w-4 text-muted-foreground" />
                    </CardHeader>
                    <CardContent>
                        <div className="text-2xl font-bold">{stats.pendingVerifications || 0}</div>
                        <p className="text-xs text-muted-foreground">
                            <T k="adminRequireVerification" />
                        </p>
                    </CardContent>
                </Card>
            </div>
        </div>
    );
}
