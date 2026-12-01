// @vitest-environment node
import { describe, expect, it, vi } from 'vitest';
import { NextRequest } from 'next/server';
const { getToken } = vi.hoisted(() => ({ getToken: vi.fn() }));
vi.mock('next-auth/jwt', () => ({ getToken }));
import { proxy } from '@/proxy';

describe('dashboard role protection', () => {
    const expectations = {
        anonymous: ['/login', '/login', '/login'],
        student: ['/', '/dashboard/student', null],
        instructor: ['/', null, '/dashboard/instructor'],
        admin: [null, null, null],
    };
    for (const [role, targets] of Object.entries(expectations)) {
        for (const [index, section] of ['admin', 'instructor', 'student'].entries()) {
            it(`${role} -> /dashboard/${section}`, async () => {
                getToken.mockResolvedValue(role === 'anonymous' ? null : { userType: role });
                const response = await proxy(new NextRequest(`https://example.test/dashboard/${section}`));
                const location = response.headers.get('location');
                if (targets[index]) {
                    expect(response.status).toBe(307);
                    expect(new URL(location!).pathname).toBe(targets[index]);
                    if (role === 'anonymous') expect(new URL(location!).searchParams.get('callbackUrl')).toBe(`/dashboard/${section}`);
                } else {
                    expect(location).toBeNull();
                    expect(response.headers.get('x-middleware-next')).toBe('1');
                }
                expect(getToken).toHaveBeenLastCalledWith(expect.objectContaining({ secureCookie: true }));
            });
        }
    }
    it('uses the non-secure cookie on HTTP localhost', async () => {
        getToken.mockResolvedValue({ userType: 'student' });
        await proxy(new NextRequest('http://localhost/dashboard/student'));
        expect(getToken).toHaveBeenLastCalledWith(expect.objectContaining({ secureCookie: false }));
    });
});
