import prisma from '@/lib/prisma';

// Call only after authorizing the request as admin.
export async function getAdminStats() {
    const [
        totalUsers,
        totalInstructors,
        totalStudents,
        totalBookings,
        completedBookings,
        pendingVerifications,
    ] = await Promise.all([
        prisma.user.count(),
        prisma.user.count({ where: { userType: 'instructor' } }),
        prisma.user.count({ where: { userType: 'student' } }),
        prisma.booking.count(),
        prisma.booking.count({ where: { status: 'completed' } }),
        prisma.instructorProfile.count({ where: { isVerified: false } }),
    ]);

    // Calculate total revenue (from completed bookings)
    const revenueData = await prisma.booking.aggregate({
        where: { status: 'completed' },
        _sum: { price: true },
    });

    const totalRevenue = Number(revenueData._sum.price || 0);

    return {
        totalUsers,
        totalInstructors,
        totalStudents,
        totalBookings,
        completedBookings,
        pendingVerifications,
        totalRevenue,
    };
}
