// @vitest-environment node
import { afterAll, afterEach, expect, it, vi } from 'vitest';
import { NextRequest } from 'next/server';
import bcrypt from 'bcrypt';

vi.hoisted(() => {
    const url = new URL(process.env.TEST_DATABASE_URL || 'file:///missing');
    if (!['postgres:', 'postgresql:'].includes(url.protocol)
        || !['localhost', '127.0.0.1'].includes(url.hostname)
        || url.pathname !== '/surf_test' || url.username !== 'surf_test') {
        throw new Error('Seed tests require disposable local TEST_DATABASE_URL for surf_test');
    }
    process.env.DATABASE_URL = url.href;
});

import prisma from '@/lib/prisma';
import { POST } from '@/app/api/admin/seed/route';

async function counts() {
    return {
        users: await prisma.user.count(),
        profiles: await prisma.instructorProfile.count(),
        locations: await prisma.location.count(),
        slots: await prisma.instructorAvailability.count(),
        bookings: await prisma.booking.count(),
        payments: await prisma.payment.count(),
        reviews: await prisma.review.count(),
        messages: await prisma.message.count(),
        notifications: await prisma.notification.count(),
        rateLimits: await prisma.rateLimit.count(),
    };
}
afterEach(() => vi.unstubAllEnvs());
afterAll(() => prisma.$disconnect());

it.each([
    { key: '', provided: 'cleanup-test-key', production: true, allow: 'true' },
    { key: 'cleanup-test-key', provided: '', production: true, allow: 'true' },
    { key: 'cleanup-test-key', provided: 'wrong', production: true, allow: 'true' },
    { key: 'cleanup-test-key', provided: 'cleanup-test-key', production: true, allow: '' },
    { key: 'cleanup-test-key', provided: 'cleanup-test-kez', production: false, allow: '' },
])('denies seed without the required key/production opt-in: %j', async ({ key, provided, production, allow }) => {
    vi.stubEnv('SEED_KEY', key);
    vi.stubEnv('NODE_ENV', production ? 'production' : 'test');
    vi.stubEnv('ALLOW_PROD_SEED', allow);
    const before = await counts();
    const response = await POST(new NextRequest('http://localhost/api/admin/seed', {
        method: 'POST', headers: { 'x-seed-key': provided },
    }));
    expect(response.status).toBe(404);
    expect(await counts()).toEqual(before);
});

it('preserves the API demo dataset, response counts and credentials', async () => {
    vi.stubEnv('SEED_KEY', 'cleanup-test-key');
    vi.stubEnv('NODE_ENV', 'production');
    vi.stubEnv('ALLOW_PROD_SEED', 'true');
    const rateLimits = await prisma.rateLimit.count();
    const response = await POST(new NextRequest('http://localhost/api/admin/seed', {
        method: 'POST', headers: { 'x-seed-key': 'cleanup-test-key' },
    }));
    expect(response.status).toBe(200);
    expect((await response.json()).stats).toEqual({ locations: 5, students: 3, instructors: 4, availabilities: 104, admin: 1 });
    expect(await counts()).toEqual({ users: 8, profiles: 4, locations: 5, slots: 104, bookings: 0, payments: 0, reviews: 0, messages: 0, notifications: 0, rateLimits });
    const users = await prisma.user.findMany();
    for (const user of users) {
        expect(await bcrypt.compare(user.userType === 'admin' ? 'admin123' : 'password123', user.passwordHash!)).toBe(true);
    }
    expect((await prisma.instructorProfile.findMany()).every(profile => profile.levels.length === 0)).toBe(true);
}, 30000);
