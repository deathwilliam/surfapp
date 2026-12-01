import { auth } from '@/lib/auth';
import { redirect } from 'next/navigation';
import prisma from '@/lib/prisma';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Calendar, Clock, MapPin, TrendingUp, Award, DollarSign, MessageSquare } from 'lucide-react';
import { isPastSlot, formatSlotDate, formatSlotTime } from '@/lib/dates';
import { BookingStatus } from '@prisma/client';
import Link from 'next/link';
import { Badge } from '@/components/ui/badge';
import { T } from '@/components/ui/T';

async function getStudentStats(userId: string) {
    const bookings = await prisma.booking.findMany({
        where: { studentId: userId },
        include: {
            instructor: {
                include: {
                    user: {
                        select: {
                            firstName: true,
                            lastName: true,
                            profileImageUrl: true,
                        },
                    },
                },
            },
            location: {
                select: {
                    name: true,
                    city: true,
                },
            },
        },
        orderBy: {
            bookingDate: 'asc',
        },
    });


    const completedBookings = bookings.filter((b) => b.status === BookingStatus.completed);
    const upcomingBookings = bookings.filter(
        (b) => !isPastSlot(b.bookingDate) && b.status !== BookingStatus.cancelled
    );
    const nextBooking = upcomingBookings[0];

    const totalSpent = completedBookings.reduce((acc, curr) => acc + Number(curr.price), 0);
    const totalHours = completedBookings.length * 2; // Assuming 2 hours per session for now

    return {
        bookings,
        completedBookings,
        upcomingBookings,
        nextBooking,
        totalSpent,
        totalHours,
    };
}

export default async function StudentDashboard() {
    const session = await auth();

    if (!session || !session.user) {
        redirect('/login');
    }

    const {
        completedBookings,
        upcomingBookings,
        nextBooking,
        totalSpent,
        totalHours,
    } = await getStudentStats(session.user.id);

    return (
        <div className="container py-10">
            <div className="mb-8 flex items-center justify-between">
                <div>
                    <h1 className="font-heading text-3xl font-bold text-primary">
                        <T k="studentGreeting" /> {session.user.firstName}! 👋
                    </h1>
                    <p className="text-muted-foreground">
                        <T k="studentDashboardSubtitle" />
                    </p>
                </div>
                <Link href="/search">
                    <Button className="bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-600 hover:to-blue-700 text-white shadow-md transition-all hover:scale-105">
                        <T k="newBooking" />
                    </Button>
                </Link>
            </div>

            <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
                {/* Upcoming Classes Stat */}
                <Card className="border-blue-100 bg-gradient-to-br from-white to-blue-50/50 shadow-sm">
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                        <CardTitle className="text-sm font-medium"><T k="upcomingClasses" /></CardTitle>
                        <Calendar className="h-4 w-4 text-muted-foreground" />
                    </CardHeader>
                    <CardContent>
                        <div className="text-2xl font-bold">{upcomingBookings.length}</div>
                        <p className="text-xs text-muted-foreground">
                            {upcomingBookings.length > 0
                                ? <T k="studentReadyToSurf" />
                                : <T k="noBookings" />}
                        </p>
                    </CardContent>
                </Card>

                {/* Completed Classes Stat */}
                <Card className="border-blue-100 bg-gradient-to-br from-white to-blue-50/50 shadow-sm">
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                        <CardTitle className="text-sm font-medium"><T k="studentCompletedClasses" /></CardTitle>
                        <Award className="h-4 w-4 text-muted-foreground" />
                    </CardHeader>
                    <CardContent>
                        <div className="text-2xl font-bold">{completedBookings.length}</div>
                        <p className="text-xs text-muted-foreground">
                            {totalHours} <T k="studentTotalSurfHours" />
                        </p>
                    </CardContent>
                </Card>

                {/* Total Spent Stat */}
                <Card className="border-blue-100 bg-gradient-to-br from-white to-blue-50/50 shadow-sm">
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                        <CardTitle className="text-sm font-medium"><T k="studentTotalSpent" /></CardTitle>
                        <DollarSign className="h-4 w-4 text-muted-foreground" />
                    </CardHeader>
                    <CardContent>
                        <div className="text-2xl font-bold">${totalSpent}</div>
                        <p className="text-xs text-muted-foreground">
                            <T k="studentLearningDesc" />
                        </p>
                    </CardContent>
                </Card>
            </div>

            <div className="mt-10 grid gap-6 md:grid-cols-2">
                {/* Next Lesson Card */}
                <div>
                    <h2 className="mb-4 font-heading text-2xl font-bold text-primary"><T k="studentNextClass" /></h2>
                    {nextBooking ? (
                        <Card className="border-blue-200 shadow-md bg-white">
                            <CardHeader>
                                <div className="flex items-start justify-between">
                                    <div className="flex gap-4">
                                        <Avatar className="h-12 w-12">
                                            <AvatarImage
                                                src={
                                                    nextBooking.instructor.user.profileImageUrl || ''
                                                }
                                                alt={nextBooking.instructor.user.firstName}
                                            />
                                            <AvatarFallback>
                                                {nextBooking.instructor.user.firstName[0]}
                                                {nextBooking.instructor.user.lastName[0]}
                                            </AvatarFallback>
                                        </Avatar>
                                        <div>
                                            <CardTitle className="text-lg">
                                                {nextBooking.instructor.user.firstName}{' '}
                                                {nextBooking.instructor.user.lastName}
                                            </CardTitle>
                                            <p className="text-sm text-muted-foreground">
                                                <T k="surfInstructor" />
                                            </p>
                                        </div>
                                    </div>
                                    <Badge
                                        variant={
                                            nextBooking.status === BookingStatus.confirmed
                                                ? 'secondary'
                                                : 'outline'
                                        }
                                    >
                                        {nextBooking.status === BookingStatus.confirmed
                                            ? <T k="statusConfirmed" />
                                            : <T k="statusPending" />}
                                    </Badge>
                                </div>
                            </CardHeader>
                            <CardContent className="space-y-4">
                                <div className="grid gap-2">
                                    <div className="flex items-center gap-2 text-sm">
                                        <Calendar className="h-4 w-4 text-muted-foreground" />
                                        <span className="font-medium">
                                            {formatSlotDate(nextBooking.bookingDate, { day: 'numeric', month: 'long', weekday: 'long' })}
                                        </span>
                                    </div>
                                    <div className="flex items-center gap-2 text-sm">
                                        <Clock className="h-4 w-4 text-muted-foreground" />
                                        <span>
                                            {formatSlotTime(nextBooking.startTime)}{' '}
                                            -{' '}
                                            {formatSlotTime(nextBooking.endTime)}
                                        </span>
                                    </div>
                                    <div className="flex items-center gap-2 text-sm">
                                        <MapPin className="h-4 w-4 text-muted-foreground" />
                                        <span>
                                            {nextBooking.location.name}, {nextBooking.location.city}
                                        </span>
                                    </div>
                                </div>
                                <div className="flex gap-2">
                                    <Link href={`/dashboard/messages/${nextBooking.id}`} className="flex-1">
                                        <Button variant="outline" className="w-full">
                                            <MessageSquare className="mr-2 h-4 w-4" />
                                            <T k="studentMessageBtn" />
                                        </Button>
                                    </Link>
                                    <Link href="/bookings" className="flex-1">
                                        <Button variant="outline" className="w-full">
                                            <T k="studentViewDetails" />
                                        </Button>
                                    </Link>
                                </div>
                            </CardContent>
                        </Card>
                    ) : (
                        <Card className="flex h-[250px] flex-col items-center justify-center text-center">
                            <Calendar className="mb-4 h-12 w-12 text-muted-foreground/50" />
                            <h3 className="text-lg font-semibold"><T k="studentNoUpcomingTitle" /></h3>
                            <p className="mb-4 text-sm text-muted-foreground">
                                <T k="studentNoUpcomingDesc" />
                            </p>
                            <Link href="/search">
                                <Button><T k="studentBookClass" /></Button>
                            </Link>
                        </Card>
                    )}
                </div>

                {/* Recent Activity / Tips */}
                <div>
                    <h2 className="mb-4 font-heading text-2xl font-bold text-primary"><T k="studentTipTitle" /></h2>
                    <Card className="h-full bg-gradient-to-br from-orange-50 to-orange-100 border-orange-200">
                        <CardContent className="flex h-full flex-col justify-center p-6">
                            <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-primary/10">
                                <TrendingUp className="h-6 w-6 text-primary" />
                            </div>
                            <h3 className="mb-2 text-lg font-bold"><T k="studentTipHeading" /></h3>
                            <p className="text-muted-foreground">
                                <T k="studentTipBody" />
                            </p>
                        </CardContent>
                    </Card>
                </div>
            </div>
        </div>
    );
}
