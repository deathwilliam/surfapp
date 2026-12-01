import { auth } from '@/lib/auth';
import { redirect } from 'next/navigation';
import prisma from '@/lib/prisma';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import Link from 'next/link';
import { Calendar, Users, DollarSign, Clock, MessageSquare } from 'lucide-react';
import { isPastSlot, formatSlotDate, todayInSV } from '@/lib/dates';
import { BookingStatus, UserType } from '@prisma/client';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { EarningsChart } from '@/components/dashboard/EarningsChart';
import { T } from '@/components/ui/T';

async function getInstructorStats(userId: string) {
    const instructorProfile = await prisma.instructorProfile.findUnique({
        where: { userId },
        include: {
            bookings: {
                include: {
                    student: {
                        select: {
                            firstName: true,
                            lastName: true,
                            profileImageUrl: true,
                            email: true,
                        },
                    },
                    location: {
                        select: {
                            name: true,
                        },
                    },
                },
            },
        },
    });

    if (!instructorProfile) return null;

    const now = todayInSV();
    const bookings = instructorProfile.bookings;

    // Stats
    const totalStudents = new Set(bookings.map((b) => b.studentId)).size;
    const completedBookings = bookings.filter((b) => b.status === BookingStatus.completed);
    const totalHours = completedBookings.length * 2; // Assuming 2 hours per session
    const totalEarnings = completedBookings.reduce((acc, curr) => acc + Number(curr.price), 0);

    // Show all Confirmed bookings (even past ones that haven't been completed yet) 
    // AND future or current day Pending bookings

    const upcomingClasses = bookings
        .filter(
            (b) =>
                b.status === BookingStatus.confirmed ||
                (!isPastSlot(b.bookingDate) && b.status === BookingStatus.pending)
        )
        .sort((a, b) => new Date(a.bookingDate).getTime() - new Date(b.bookingDate).getTime())
        .slice(0, 5);

    // Monthly Earnings Data for Chart (Last 6 months)
    const last6Months = Array.from({ length: 6 }, (_, index) =>
        new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - 5 + index, 1))
    );

    const monthlyEarnings = last6Months.map((month) => {
        const monthKey = month.toISOString().slice(0, 7);

        const monthlyTotal = bookings
            .filter(
                (b) =>
                    b.status === BookingStatus.completed &&
                    b.bookingDate.toISOString().slice(0, 7) === monthKey
            )
            .reduce((acc, curr) => acc + Number(curr.price), 0);

        return {
            name: formatSlotDate(month, { month: 'short' }),
            total: monthlyTotal,
        };
    });

    return {
        totalStudents,
        totalHours,
        totalEarnings,
        upcomingClasses,
        monthlyEarnings,
    };
}

export default async function InstructorDashboard() {
    const session = await auth();

    if (!session || !session.user || session.user.userType !== UserType.instructor) {
        redirect('/dashboard/student');
    }

    const stats = await getInstructorStats(session.user.id);

    if (!stats) {
        return <div><T k="instructorProfileLoadError" /></div>;
    }

    const { totalStudents, totalHours, totalEarnings, upcomingClasses, monthlyEarnings } = stats;

    return (
        <div className="container py-10">
            <div className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                <div>
                    <h1 className="font-heading text-3xl font-bold text-foreground">
                        <T k="instructorDashboardTitle" />
                    </h1>
                    <p className="text-muted-foreground">
                        <T k="instructorDashboardSubtitle" />
                    </p>
                </div>
                <div className="flex flex-wrap gap-2">
                    <Link href="/profile/instructor">
                        <Button variant="outline"><T k="profile" /></Button>
                    </Link>
                    <Link href="/bookings/instructor">
                        <Button><T k="instructorManageClasses" /></Button>
                    </Link>
                </div>
            </div>

            {/* Stats Cards */}
            <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-4">
                <Card className="border-border bg-card shadow-sm">
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                        <CardTitle className="text-sm font-medium"><T k="instructorTotalEarnings" /></CardTitle>
                        <DollarSign className="h-4 w-4 text-muted-foreground" />
                    </CardHeader>
                    <CardContent>
                        <div className="text-2xl font-bold">${totalEarnings}</div>
                        <p className="text-xs text-muted-foreground">
                            <T k="instructorEarningsTrend" />
                        </p>
                    </CardContent>
                </Card>
                <Card className="border-border bg-card shadow-sm">
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                        <CardTitle className="text-sm font-medium"><T k="instructorStudentsStat" /></CardTitle>
                        <Users className="h-4 w-4 text-muted-foreground" />
                    </CardHeader>
                    <CardContent>
                        <div className="text-2xl font-bold">{totalStudents}</div>
                        <p className="text-xs text-muted-foreground">
                            <T k="instructorUniqueStudents" />
                        </p>
                    </CardContent>
                </Card>
                <Card className="border-border bg-card shadow-sm">
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                        <CardTitle className="text-sm font-medium"><T k="instructorHoursTaught" /></CardTitle>
                        <Clock className="h-4 w-4 text-muted-foreground" />
                    </CardHeader>
                    <CardContent>
                        <div className="text-2xl font-bold">{totalHours}</div>
                        <p className="text-xs text-muted-foreground">
                            <T k="instructorTotalWaterHours" />
                        </p>
                    </CardContent>
                </Card>
                <Card className="border-border bg-card shadow-sm">
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                        <CardTitle className="text-sm font-medium"><T k="instructorActiveClasses" /></CardTitle>
                        <Calendar className="h-4 w-4 text-muted-foreground" />
                    </CardHeader>
                    <CardContent>
                        <div className="text-2xl font-bold">{upcomingClasses.length}</div>
                        <p className="text-xs text-muted-foreground">
                            <T k="instructorConfirmedUpcoming" />
                        </p>
                    </CardContent>
                </Card>
            </div>

            <div className="mt-6 grid gap-6 md:grid-cols-2 lg:grid-cols-7">
                {/* Chart */}
                <Card className="col-span-full lg:col-span-4 border-border shadow-sm">
                    <CardHeader>
                        <CardTitle><T k="instructorEarningsOverview" /></CardTitle>
                    </CardHeader>
                    <CardContent className="pl-2">
                        <EarningsChart data={monthlyEarnings} />
                    </CardContent>
                </Card>

                {/* Recent Activity / Upcoming Classes */}
                <Card className="col-span-full lg:col-span-3 border-border shadow-sm">
                    <CardHeader>
                        <CardTitle><T k="upcomingClasses" /></CardTitle>
                    </CardHeader>
                    <CardContent>
                        <div className="space-y-8">
                            {upcomingClasses.length > 0 ? (
                                upcomingClasses.map((booking) => (
                                    <div key={booking.id} className="flex items-center">
                                        <Avatar className="h-9 w-9">
                                            <AvatarImage
                                                src={booking.student.profileImageUrl || ''}
                                                alt={booking.student.firstName}
                                            />
                                            <AvatarFallback>
                                                {booking.student.firstName[0]}
                                                {booking.student.lastName[0]}
                                            </AvatarFallback>
                                        </Avatar>
                                        <div className="ml-4 flex-1 space-y-1">
                                            <p className="text-sm font-medium leading-none">
                                                {booking.student.firstName} {booking.student.lastName}
                                            </p>
                                            <p className="text-sm text-muted-foreground">
                                                {formatSlotDate(booking.bookingDate, { day: 'numeric', month: 'short' })}{' '}
                                                - {booking.location.name}
                                            </p>
                                        </div>
                                        <div className="ml-auto flex items-center gap-2">
                                            <span className="font-medium">
                                                +${Number(booking.price)}
                                            </span>
                                            <Link href={`/dashboard/messages?bookingId=${booking.id}`}>
                                                <Button size="icon" variant="ghost" className="h-10 w-10">
                                                    <MessageSquare className="h-4 w-4" />
                                                    <span className="sr-only"><T k="messages" /></span>
                                                </Button>
                                            </Link>
                                        </div>
                                    </div>
                                ))
                            ) : (
                                <div className="text-center text-sm text-muted-foreground">
                                    <T k="instructorNoUpcomingClasses" />
                                </div>
                            )}
                        </div>
                    </CardContent>
                </Card>
            </div>
        </div>
    );
}
