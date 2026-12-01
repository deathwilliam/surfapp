// @vitest-environment node
import { afterAll, afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { BookingStatus, UserType } from '@prisma/client';
import { NextRequest } from 'next/server';

const { auth } = vi.hoisted(() => {
    // Fail closed BEFORE importing Prisma. Never fall back to the project's .env.
    const url = new URL(process.env.TEST_DATABASE_URL || 'file:///missing');
    if (!['postgres:', 'postgresql:'].includes(url.protocol)
        || !['127.0.0.1', 'localhost'].includes(url.hostname)
        || url.pathname !== '/surf_test' || url.username !== 'surf_test') {
        throw new Error('Integration tests require TEST_DATABASE_URL for local disposable surf_test Postgres');
    }
    process.env.DATABASE_URL = url.href;
    return { auth: vi.fn() };
});
vi.mock('@/lib/auth', () => ({ auth }));
vi.mock('@/lib/resend', () => ({ resend: { emails: { send: vi.fn() } } }));

import prisma from '@/lib/prisma';
import { POST as book } from '@/app/api/bookings/route';
import { PATCH as changeStatus } from '@/app/api/bookings/[id]/status/route';
import { POST as register } from '@/app/api/auth/register/route';
import { POST as seed } from '@/app/api/admin/seed/route';
import { getAdminStats } from '@/lib/admin/stats';
import { getAdminUsers } from '@/lib/admin/users';
import { GET as adminStats } from '@/app/api/admin/stats/route';
import { GET as adminUsers } from '@/app/api/admin/users/route';

const ids = {
    student: '00000000-0000-4000-8000-000000000001',
    instructor: '00000000-0000-4000-8000-000000000002',
    admin: '00000000-0000-4000-8000-000000000003',
    outsider: '00000000-0000-4000-8000-000000000004',
    profile: '00000000-0000-4000-8000-000000000005',
    location: '00000000-0000-4000-8000-000000000006',
    slot: '00000000-0000-4000-8000-000000000007',
};
function login(role: 'student' | 'instructor' | 'admin' | 'outsider' | 'anonymous') {
    auth.mockResolvedValue(role === 'anonymous' ? null : {
        user: { id: ids[role], userType: role === 'outsider' ? 'student' : role, firstName: 'Test' },
    });
}
function request(path: string, body: unknown, method = 'POST') {
    return new NextRequest(`http://localhost${path}`, {
        method, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body),
    });
}
function reserve(extra: Record<string, unknown> = {}) {
    return book(request('/api/bookings', { availabilityId: ids.slot, ...extra }));
}
function patch(id: string, status: BookingStatus, cancellationReason: string | undefined = 'Test cancellation') {
    return changeStatus(request(`/api/bookings/${id}/status`, { status, cancellationReason }, 'PATCH'), {
        params: Promise.resolve({ id }),
    });
}
async function createBooking(status: BookingStatus) {
    await prisma.instructorAvailability.update({ where: { id: ids.slot }, data: { currentBookings: 1, isAvailable: false } });
    return prisma.booking.create({ data: {
        studentId: ids.student, instructorId: ids.profile, locationId: ids.location,
        availabilityId: ids.slot, bookingDate: new Date('2026-11-30T00:00:00Z'),
        startTime: new Date('1970-01-01T19:00:00Z'), endTime: new Date('1970-01-01T20:00:00Z'),
        price: 35, status,
    } });
}

beforeEach(async () => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date('2026-12-01T00:01:00Z')); // Nov 30, 18:01 in El Salvador
    vi.stubEnv('RESEND_API_KEY', '');
    vi.stubEnv('SEED_KEY', '');
    await prisma.rateLimit.deleteMany();
    await prisma.notification.deleteMany();
    await prisma.message.deleteMany();
    await prisma.review.deleteMany();
    await prisma.booking.deleteMany();
    await prisma.instructorAvailability.deleteMany();
    await prisma.instructorProfile.deleteMany();
    await prisma.user.deleteMany();
    await prisma.location.deleteMany();
    for (const role of ['student', 'instructor', 'admin', 'outsider'] as const) {
        await prisma.user.create({ data: {
            id: ids[role], email: `${role}@example.test`, firstName: role, lastName: 'Test',
            userType: role === 'outsider' ? UserType.student : role,
        } });
    }
    await prisma.instructorProfile.create({ data: { id: ids.profile, userId: ids.instructor, hourlyRate: 35, isVerified: true } });
    await prisma.location.create({ data: { id: ids.location, name: 'Test Beach', address: 'Test', city: 'Test', country: 'SV', latitude: 0, longitude: 0 } });
    await prisma.instructorAvailability.create({ data: {
        id: ids.slot, instructorId: ids.profile, locationId: ids.location,
        date: new Date('2026-11-30T00:00:00Z'), startTime: new Date('1970-01-01T19:00:00Z'),
        endTime: new Date('1970-01-01T20:00:00Z'), maxStudents: 1,
    } });
    login('student');
});
afterEach(() => { vi.useRealTimers(); vi.unstubAllEnvs(); });
afterAll(async () => { await prisma.$disconnect(); });

describe('POST /api/bookings with real Postgres', () => {
    it('uses the slot instructor, price and location despite client spoofing; accepts today after 18:00', async () => {
        const response = await reserve({ instructorId: ids.outsider, price: 1, locationId: ids.outsider });
        expect(response.status).toBe(201);
        const booking = await prisma.booking.findFirstOrThrow();
        expect(booking.instructorId).toBe(ids.profile);
        expect(Number(booking.price)).toBe(35);
        expect(booking.locationId).toBe(ids.location);
    });
    it('rejects unverified instructors', async () => {
        await prisma.instructorProfile.update({ where: { id: ids.profile }, data: { isVerified: false } });
        expect((await reserve()).status).toBe(400);
        expect(await prisma.booking.count()).toBe(0);
    });
    it('rejects the instructor booking their own slot', async () => {
        login('instructor');
        expect((await reserve()).status).toBe(400);
    });
    it('rejects dates before today in El Salvador', async () => {
        await prisma.instructorAvailability.update({ where: { id: ids.slot }, data: { date: new Date('2026-11-29T00:00:00Z') } });
        expect((await reserve()).status).toBe(400);
    });
    it('rejects a slot from earlier today that already started, without reserving the seat', async () => {
        // Now is Nov 30 18:01 in El Salvador; this slot started at 09:00.
        await prisma.instructorAvailability.update({ where: { id: ids.slot }, data: { startTime: new Date('1970-01-01T09:00:00Z'), endTime: new Date('1970-01-01T10:00:00Z') } });
        const response = await reserve();
        expect(response.status).toBe(400);
        expect(await response.json()).toEqual({ error: 'Este horario ya pasó' });
        expect(await prisma.booking.count()).toBe(0);
        expect(await prisma.instructorAvailability.findUniqueOrThrow({ where: { id: ids.slot } })).toMatchObject({ currentBookings: 0 });
    });
    it('rejects a slot starting at the current minute', async () => {
        await prisma.instructorAvailability.update({ where: { id: ids.slot }, data: { startTime: new Date('1970-01-01T18:01:00Z') } });
        expect((await reserve()).status).toBe(400);
    });
    it('accepts an early slot tomorrow', async () => {
        await prisma.instructorAvailability.update({ where: { id: ids.slot }, data: { date: new Date('2026-12-01T00:00:00Z'), startTime: new Date('1970-01-01T06:00:00Z') } });
        expect((await reserve()).status).toBe(201);
    });
    it('uses the El Salvador clock, not UTC, near midnight', async () => {
        // 05:59Z on Dec 1 is still Nov 30 23:59 in El Salvador: a 23:30 slot of Nov 30 has started,
        // while a Dec 1 00:30 slot has not, even though UTC already says Dec 1 05:59.
        vi.setSystemTime(new Date('2026-12-01T05:59:00Z'));
        await prisma.instructorAvailability.update({ where: { id: ids.slot }, data: { startTime: new Date('1970-01-01T23:30:00Z') } });
        expect((await reserve()).status).toBe(400);
        await prisma.instructorAvailability.update({ where: { id: ids.slot }, data: { date: new Date('2026-12-01T00:00:00Z'), startTime: new Date('1970-01-01T00:30:00Z') } });
        expect((await reserve()).status).toBe(201);
    });
    it('rejects full slots even if isAvailable is stale', async () => {
        await prisma.instructorAvailability.update({ where: { id: ids.slot }, data: { currentBookings: 1 } });
        expect((await reserve()).status).toBe(409);
    });
    it('allows exactly one of two concurrent requests for one seat', async () => {
        const responses = await Promise.all([reserve(), reserve()]);
        expect(responses.map(r => r.status).sort()).toEqual([201, 409]);
        expect(await prisma.booking.count()).toBe(1);
        expect(await prisma.instructorAvailability.findUniqueOrThrow({ where: { id: ids.slot } })).toMatchObject({ currentBookings: 1, isAvailable: false });
    });
    it('requires a session', async () => { login('anonymous'); expect((await reserve()).status).toBe(401); });
});

// Explicit contract, independent of the implementation's switch statement.
const allowed = {
    student: ['pending:cancelled', 'confirmed:cancelled'],
    instructor: ['pending:confirmed', 'pending:cancelled', 'confirmed:cancelled', 'confirmed:completed', 'confirmed:no_show'],
};
describe('PATCH status transition matrix', () => {
    for (const role of ['student', 'instructor', 'admin', 'outsider', 'anonymous'] as const) {
        for (const from of Object.values(BookingStatus)) {
            for (const to of Object.values(BookingStatus)) {
                it(`${role}: ${from} -> ${to}`, async () => {
                    const booking = await createBooking(from);
                    login(role);
                    const permitted = (role === 'student' || role === 'instructor') && allowed[role].includes(`${from}:${to}`);
                    const expected = role === 'anonymous' ? 401
                        : role === 'admin' || role === 'outsider' ? 403
                        : permitted ? 200
                        : role === 'student' && ['confirmed', 'completed', 'no_show'].includes(to) ? 403
                        : from === 'cancelled' && to === 'cancelled' ? 409 : 400;
                    expect((await patch(booking.id, to)).status).toBe(expected);
                    expect((await prisma.booking.findUniqueOrThrow({ where: { id: booking.id } })).status).toBe(permitted ? to : from);
                    const slot = await prisma.instructorAvailability.findUniqueOrThrow({ where: { id: ids.slot } });
                    expect(slot.currentBookings).toBe(permitted && to === 'cancelled' ? 0 : 1);
                    expect(await prisma.notification.count()).toBe(permitted ? 1 : 0);
                    expect((await prisma.instructorProfile.findUniqueOrThrow({ where: { id: ids.profile } })).totalClasses).toBe(permitted && to === 'completed' ? 1 : 0);
                });
            }
        }
    }
    it('returns 409 on a repeated cancellation and never decrements twice', async () => {
        const booking = await createBooking('pending');
        expect((await patch(booking.id, 'cancelled')).status).toBe(200);
        expect((await patch(booking.id, 'cancelled')).status).toBe(409);
        expect((await prisma.instructorAvailability.findUniqueOrThrow({ where: { id: ids.slot } })).currentBookings).toBe(0);
    });
    it('cancels concurrently only once', async () => {
        const booking = await createBooking('confirmed');
        const responses = await Promise.all([patch(booking.id, 'cancelled'), patch(booking.id, 'cancelled')]);
        expect(responses.map(r => r.status).sort()).toEqual([200, 409]);
        expect((await prisma.instructorAvailability.findUniqueOrThrow({ where: { id: ids.slot } })).currentBookings).toBe(0);
        expect(await prisma.notification.count()).toBe(1);
    });
    it('does not make an already-zero seat counter negative', async () => {
        const booking = await createBooking('pending');
        await prisma.instructorAvailability.update({ where: { id: ids.slot }, data: { currentBookings: 0 } });
        expect((await patch(booking.id, 'cancelled')).status).toBe(200);
        expect((await prisma.instructorAvailability.findUniqueOrThrow({ where: { id: ids.slot } })).currentBookings).toBe(0);
    });
    it('requires a cancellation reason', async () => {
        const booking = await createBooking('pending');
        expect((await patch(booking.id, 'cancelled', '')).status).toBe(400);
    });
});

it('rejects public admin registration without inserting a user', async () => {
    const count = await prisma.user.count();
    const response = await register(request('/api/auth/register', {
        email: 'new-admin@example.test', password: 'SecurePass123!', confirmPassword: 'SecurePass123!',
        firstName: 'Test', lastName: 'Admin', userType: 'admin',
    }));
    expect(response.status).toBe(400);
    expect(await prisma.user.count()).toBe(count);
});
it('returns 404 for seed without SEED_KEY and leaves existing rows intact', async () => {
    const count = await prisma.user.count();
    const response = await seed(new NextRequest('http://localhost/api/admin/seed', { method: 'POST', headers: { 'x-seed-key': 'anything' } }));
    expect(response.status).toBe(404);
    expect(await prisma.user.count()).toBe(count);
});

describe('shared admin queries and authorized API routes', () => {
    it('returns the same statistics directly and through the API', async () => {
        await createBooking('completed');
        login('admin');
        const stats = await getAdminStats();
        expect(stats).toMatchObject({ totalUsers: 4, totalInstructors: 1, totalStudents: 2, totalBookings: 1, completedBookings: 1, totalRevenue: 35 });
        expect(await (await adminStats()).json()).toEqual(stats);
    });
    it('filters users and supplies instructor identifiers without password hashes', async () => {
        login('admin');
        const users = await getAdminUsers({ userType: 'instructor', search: 'INSTRUCTOR' });
        expect(users).toHaveLength(1);
        expect(users[0].instructorProfile?.id).toBe(ids.profile);
        expect(users[0]).not.toHaveProperty('passwordHash');
        const response = await adminUsers(new NextRequest('http://localhost/api/admin/users?userType=instructor&search=INSTRUCTOR'));
        expect(response.status).toBe(200);
        expect(await response.json()).toEqual(JSON.parse(JSON.stringify(users)));
    });
    it.each(['student', 'instructor', 'anonymous'] as const)('denies admin APIs to %s', async (role) => {
        login(role);
        const expected = role === 'anonymous' ? 401 : 403;
        expect((await adminStats()).status).toBe(expected);
        expect((await adminUsers(new NextRequest('http://localhost/api/admin/users'))).status).toBe(expected);
    });
    it('rejects invalid role filters before querying', async () => {
        login('admin');
        expect((await adminUsers(new NextRequest('http://localhost/api/admin/users?userType=invalid'))).status).toBe(400);
    });
});
