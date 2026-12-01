// @vitest-environment node
// Integration tests for the senior-analysis changes: availability validation,
// instructor verification, per-user message hiding, reviews, rate limiting
// and level filtering. Same disposable-Postgres harness as
// booking.integration.test.ts.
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
vi.mock('@/lib/auth', () => ({ auth, handlers: { GET: vi.fn(), POST: vi.fn(async () => Response.json({ url: 'http://localhost/ok' })) } }));
vi.mock('@/lib/resend', () => ({ resend: { emails: { send: vi.fn() } }, getEmailFrom: () => 'test', buildAppUrl: (p: string) => p }));

import prisma from '@/lib/prisma';
import { DELETE as deleteSlot, POST as createSlots } from '@/app/api/instructor/availability/route';
import { POST as verify } from '@/app/api/admin/instructors/[id]/verify/route';
import { GET as getMessages, POST as sendMessage } from '@/app/api/messages/route';
import { DELETE as clearConversation } from '@/app/api/messages/clear/route';
import { DELETE as clearAll } from '@/app/api/messages/clear-all/route';
import { GET as unread } from '@/app/api/messages/unread/route';
import { POST as review } from '@/app/api/reviews/route';
import { POST as register } from '@/app/api/auth/register/route';
import { POST as nextAuthPost } from '@/app/api/auth/[...nextauth]/route';
import { GET as instructors } from '@/app/api/instructors/route';

const ids = {
    student: '00000000-0000-4000-8000-000000000101',
    instructor: '00000000-0000-4000-8000-000000000102',
    admin: '00000000-0000-4000-8000-000000000103',
    newInstructor: '00000000-0000-4000-8000-000000000104',
    profile: '00000000-0000-4000-8000-000000000105',
    newProfile: '00000000-0000-4000-8000-000000000106',
    location: '00000000-0000-4000-8000-000000000107',
    closedLocation: '00000000-0000-4000-8000-000000000108',
    slot: '00000000-0000-4000-8000-000000000109',
    booking: '00000000-0000-4000-8000-000000000110',
};

function login(id: string | null, userType?: UserType) {
    auth.mockResolvedValue(id ? { user: { id, userType, firstName: 'Test' } } : null);
}
function req(path: string, body?: unknown, method = 'POST', headers: Record<string, string> = {}) {
    return new NextRequest(`http://localhost${path}`, {
        method,
        headers: { 'Content-Type': 'application/json', ...headers },
        body: body === undefined ? undefined : JSON.stringify(body),
    });
}
const slotTime = (hhmm: string) => new Date(`1970-01-01T${hhmm}:00Z`);

beforeEach(async () => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date('2026-12-01T00:01:00Z')); // Nov 30, 18:01 in El Salvador
    await prisma.rateLimit.deleteMany();
    await prisma.notification.deleteMany();
    await prisma.message.deleteMany();
    await prisma.review.deleteMany();
    await prisma.booking.deleteMany();
    await prisma.instructorAvailability.deleteMany();
    await prisma.instructorProfile.deleteMany();
    await prisma.user.deleteMany();
    await prisma.location.deleteMany();

    for (const [key, type] of [['student', 'student'], ['instructor', 'instructor'], ['admin', 'admin'], ['newInstructor', 'instructor']] as const) {
        await prisma.user.create({ data: { id: ids[key], email: `${key}@example.test`, firstName: key, lastName: 'Test', userType: type } });
    }
    await prisma.instructorProfile.create({ data: { id: ids.profile, userId: ids.instructor, hourlyRate: 35, bio: 'Experienced', isVerified: true, levels: ['beginner'] } });
    await prisma.instructorProfile.create({ data: { id: ids.newProfile, userId: ids.newInstructor, hourlyRate: 0, isVerified: false } });
    await prisma.location.create({ data: { id: ids.location, name: 'Beach', address: 'A', city: 'C', country: 'SV', latitude: 0, longitude: 0 } });
    await prisma.location.create({ data: { id: ids.closedLocation, name: 'Closed', address: 'A', city: 'C', country: 'SV', latitude: 0, longitude: 0, isActive: false } });
    await prisma.instructorAvailability.create({ data: {
        id: ids.slot, instructorId: ids.profile, locationId: ids.location, date: new Date('2026-12-05T00:00:00Z'),
        startTime: slotTime('09:00'), endTime: slotTime('10:00'), maxStudents: 4,
    } });
});
afterEach(() => { vi.useRealTimers(); });
afterAll(async () => { await prisma.$disconnect(); });

describe('POST/DELETE /api/instructor/availability', () => {
    const create = (body: unknown) => createSlots(req('/api/instructor/availability', body));

    it('stores HH:mm as the same UTC wall clock and maxStudents', async () => {
        login(ids.instructor, 'instructor');
        const res = await create({ date: '2026-12-05', locationId: ids.location, maxStudents: 3, timeSlots: [{ startTime: '11:00', endTime: '12:30' }] });
        expect(res.status).toBe(200);
        const slot = await prisma.instructorAvailability.findFirstOrThrow({ where: { startTime: slotTime('11:00') } });
        expect(slot.endTime.toISOString()).toBe('1970-01-01T12:30:00.000Z');
        expect(slot.maxStudents).toBe(3);
    });

    it.each([
        ['overlap with an existing slot', { date: '2026-12-05', timeSlots: [{ startTime: '09:30', endTime: '10:30' }] }, 409],
        ['overlap inside the request', { date: '2026-12-06', timeSlots: [{ startTime: '08:00', endTime: '09:00' }, { startTime: '08:30', endTime: '09:30' }] }, 400],
        ['end before start', { date: '2026-12-06', timeSlots: [{ startTime: '14:00', endTime: '10:00' }] }, 400],
        ['bad time format', { date: '2026-12-06', timeSlots: [{ startTime: '9', endTime: '10:00' }] }, 400],
        ['past date (El Salvador calendar)', { date: '2026-11-29', timeSlots: [{ startTime: '08:00', endTime: '09:00' }] }, 400],
        ['more than 20 slots', { date: '2026-12-06', timeSlots: Array.from({ length: 21 }, (_, i) => ({ startTime: `0${i % 10}:00`, endTime: `0${i % 10}:30` })) }, 400],
    ])('rejects %s', async (_name, body, status) => {
        login(ids.instructor, 'instructor');
        const res = await create({ locationId: ids.location, ...body });
        expect(res.status).toBe(status);
    });

    it('accepts adjacent slots and same-day today (after 18:00 local)', async () => {
        login(ids.instructor, 'instructor');
        const res = await create({ date: '2026-11-30', locationId: ids.location, timeSlots: [{ startTime: '19:00', endTime: '20:00' }, { startTime: '20:00', endTime: '21:00' }] });
        expect(res.status).toBe(200);
    });

    it('rejects an inactive location', async () => {
        login(ids.instructor, 'instructor');
        const res = await create({ date: '2026-12-06', locationId: ids.closedLocation, timeSlots: [{ startTime: '08:00', endTime: '09:00' }] });
        expect(res.status).toBe(400);
    });

    it('refuses to delete a slot with an active booking even with free seats', async () => {
        await prisma.booking.create({ data: {
            id: ids.booking, studentId: ids.student, instructorId: ids.profile, locationId: ids.location, availabilityId: ids.slot,
            bookingDate: new Date('2026-12-05T00:00:00Z'), startTime: slotTime('09:00'), endTime: slotTime('10:00'), price: 35, status: BookingStatus.pending,
        } });
        await prisma.instructorAvailability.update({ where: { id: ids.slot }, data: { currentBookings: 1 } });
        login(ids.instructor, 'instructor');
        const res = await deleteSlot(req(`/api/instructor/availability?id=${ids.slot}`, undefined, 'DELETE'));
        expect(res.status).toBe(409);
        expect(await prisma.instructorAvailability.count({ where: { id: ids.slot } })).toBe(1);
    });

    it('deletes a slot without bookings; rejects a non-uuid id', async () => {
        login(ids.instructor, 'instructor');
        expect((await deleteSlot(req('/api/instructor/availability?id=nope', undefined, 'DELETE'))).status).toBe(400);
        expect((await deleteSlot(req(`/api/instructor/availability?id=${ids.slot}`, undefined, 'DELETE'))).status).toBe(200);
    });
});

describe('POST /api/admin/instructors/[id]/verify', () => {
    const call = (userId: string, body: unknown) =>
        verify(req(`/api/admin/instructors/${userId}/verify`, body), { params: Promise.resolve({ id: userId }) });

    it('"reject" un-verifies instead of verifying', async () => {
        login(ids.admin, 'admin');
        const res = await call(ids.instructor, { verified: false });
        expect(res.status).toBe(200);
        expect((await prisma.instructorProfile.findUniqueOrThrow({ where: { id: ids.profile } })).isVerified).toBe(false);
    });

    it('refuses to verify an instructor with $0 rate or no bio', async () => {
        login(ids.admin, 'admin');
        const res = await call(ids.newInstructor, { verified: true });
        expect(res.status).toBe(400);
        expect((await prisma.instructorProfile.findUniqueOrThrow({ where: { id: ids.newProfile } })).isVerified).toBe(false);
    });

    it('is idempotent: repeating a decision does not notify twice', async () => {
        login(ids.admin, 'admin');
        await call(ids.instructor, { verified: false });
        await call(ids.instructor, { verified: false });
        expect(await prisma.notification.count({ where: { userId: ids.instructor } })).toBe(1);
    });

    it('requires the verified flag and an admin', async () => {
        login(ids.admin, 'admin');
        expect((await call(ids.instructor, {})).status).toBe(400);
        login(ids.student, 'student');
        expect((await call(ids.instructor, { verified: true })).status).toBe(403);
    });
});

describe('messages are hidden per participant, never deleted', () => {
    beforeEach(async () => {
        await prisma.booking.create({ data: {
            id: ids.booking, studentId: ids.student, instructorId: ids.profile, locationId: ids.location, availabilityId: ids.slot,
            bookingDate: new Date('2026-12-05T00:00:00Z'), startTime: slotTime('09:00'), endTime: slotTime('10:00'), price: 35, status: BookingStatus.confirmed,
        } });
        await prisma.message.createMany({ data: [
            { bookingId: ids.booking, senderId: ids.student, receiverId: ids.instructor, messageText: 'hola' },
            { bookingId: ids.booking, senderId: ids.instructor, receiverId: ids.student, messageText: 'nos vemos a las 9' },
        ] });
    });
    const list = async () => (await (await getMessages(req(`/api/messages?bookingId=${ids.booking}`, undefined, 'GET'))).json()).length;

    it('clearing one conversation hides it for the student only', async () => {
        login(ids.student, 'student');
        expect((await clearConversation(req(`/api/messages/clear?bookingId=${ids.booking}`, undefined, 'DELETE'))).status).toBe(200);
        expect(await list()).toBe(0);
        expect(await (await unread()).json()).toEqual({ count: 0 });
        login(ids.instructor, 'instructor');
        expect(await list()).toBe(2);
        expect(await prisma.message.count()).toBe(2);
    });

    it('clear-all hides everything for the caller only', async () => {
        login(ids.instructor, 'instructor');
        expect((await clearAll()).status).toBe(200);
        expect(await list()).toBe(0);
        login(ids.student, 'student');
        expect(await list()).toBe(2);
    });

    it.each([
        ['blank text', { bookingId: ids.booking, messageText: '   ' }],
        ['too long', { bookingId: ids.booking, messageText: 'a'.repeat(2001) }],
        ['non-string', { bookingId: ids.booking, messageText: 123 }],
        ['non-uuid booking', { bookingId: 'x', messageText: 'hola' }],
    ])('rejects %s with 400', async (_name, body) => {
        login(ids.student, 'student');
        expect((await sendMessage(req('/api/messages', body))).status).toBe(400);
    });
});

describe('POST /api/reviews', () => {
    beforeEach(async () => {
        await prisma.booking.create({ data: {
            id: ids.booking, studentId: ids.student, instructorId: ids.profile, locationId: ids.location,
            bookingDate: new Date('2026-11-20T00:00:00Z'), startTime: slotTime('09:00'), endTime: slotTime('10:00'), price: 35, status: BookingStatus.completed,
        } });
        login(ids.student, 'student');
    });

    it('rejects non-integer ratings', async () => {
        expect((await review(req('/api/reviews', { bookingId: ids.booking, rating: 4.5 }))).status).toBe(400);
    });

    it('updates the instructor average; concurrent duplicates create one review', async () => {
        const [a, b] = await Promise.all([
            review(req('/api/reviews', { bookingId: ids.booking, rating: 4 })),
            review(req('/api/reviews', { bookingId: ids.booking, rating: 5 })),
        ]);
        expect([a.status, b.status].sort()).toEqual([200, 409]);
        expect(await prisma.review.count()).toBe(1);
        const profile = await prisma.instructorProfile.findUniqueOrThrow({ where: { id: ids.profile } });
        expect(profile.totalReviews).toBe(1);
    });
});

describe('rate limiting', () => {
    const credentials = (email: string) => {
        const body = new URLSearchParams({ email, password: 'wrong', csrfToken: 'x' });
        return new NextRequest('http://localhost/api/auth/callback/credentials', {
            method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded', 'x-forwarded-for': '203.0.113.7' }, body,
        });
    };

    it('blocks the 11th login attempt for the same email with the signIn() { url } shape', async () => {
        for (let i = 0; i < 10; i++) expect((await nextAuthPost(credentials('victim@example.test'))).status).toBe(200);
        const blocked = await nextAuthPost(credentials('VICTIM@example.test'));
        expect(blocked.status).toBe(429);
        expect((await blocked.json()).url).toContain('error=RateLimited');
        expect(blocked.headers.get('Retry-After')).toMatch(/^\d+$/);
    });

    it('blocks the 6th registration from one IP', async () => {
        const body = { email: 'x@example.test', password: 'x', confirmPassword: 'x', firstName: 'Aa', lastName: 'Bb', userType: 'student' };
        for (let i = 0; i < 5; i++) {
            expect((await register(req('/api/auth/register', body, 'POST', { 'x-forwarded-for': '198.51.100.9' }))).status).toBe(400);
        }
        expect((await register(req('/api/auth/register', body, 'POST', { 'x-forwarded-for': '198.51.100.9' }))).status).toBe(429);
        expect((await register(req('/api/auth/register', body, 'POST', { 'x-forwarded-for': '198.51.100.10' }))).status).toBe(400);
    });
});

describe('GET /api/instructors level filter', () => {
    it('filters by declared levels and ignores unknown values', async () => {
        const count = async (q: string) => (await (await instructors(req(`/api/instructors${q}`, undefined, 'GET'))).json()).length;
        expect(await count('?level=beginner')).toBe(1);
        expect(await count('?level=advanced')).toBe(0);
        expect(await count('?level=bogus')).toBe(1);
    });
});
