// @vitest-environment node
import { beforeEach, expect, it, vi } from 'vitest';
import type { NextAuthConfig, Session } from 'next-auth';
import type { CredentialsConfig } from 'next-auth/providers/credentials';
import type { JWT } from 'next-auth/jwt';

const { configure, findUnique, verifyPassword } = vi.hoisted(() => ({
    configure: vi.fn<(config: NextAuthConfig) => object>(() => ({})),
    findUnique: vi.fn(), verifyPassword: vi.fn(),
}));
vi.mock('next-auth', () => ({ default: configure }));
vi.mock('next-auth/providers/credentials', () => ({ default: (options: CredentialsConfig) => options }));
vi.mock('@/lib/prisma', () => ({ default: { user: { findUnique } } }));
vi.mock('@/lib/password', () => ({ verifyPassword }));
import '@/lib/auth';

const config = configure.mock.calls[0][0];
const provider = config.providers[0] as CredentialsConfig;
const authorize = provider.authorize;
const user = {
    id: 'test-user', email: 'test@example.test', firstName: 'Test', lastName: 'User',
    phone: '+50312345678', userType: 'student' as const, passwordHash: 'test-hash',
    profileImageUrl: null, emailVerified: null, deletedAt: null,
};
beforeEach(() => { findUnique.mockResolvedValue(user); verifyPassword.mockResolvedValue(true); });

it('uses credentials and JWT without an adapter', async () => {
    expect(config.adapter).toBeUndefined();
    expect(config.session?.strategy).toBe('jwt');
    const result = await authorize({ email: user.email, password: 'password' }, new Request('http://localhost'));
    expect(result).toMatchObject({ id: user.id, userType: 'student', firstName: 'Test', phone: user.phone });
    expect(verifyPassword).toHaveBeenLastCalledWith('password', 'test-hash');
});
it('rejects deleted accounts', async () => {
    findUnique.mockResolvedValue({ ...user, deletedAt: new Date() });
    expect(await authorize({ email: user.email, password: 'password' }, new Request('http://localhost'))).toBeNull();
});
it('rejects invalid passwords', async () => {
    verifyPassword.mockResolvedValue(false);
    expect(await authorize({ email: user.email, password: 'wrong' }, new Request('http://localhost'))).toBeNull();
});
it('copies identity and role through JWT and session callbacks', async () => {
    const token = await config.callbacks!.jwt!({
        token: {} as JWT, user, account: null, trigger: 'signIn',
    });
    expect(token).toMatchObject({ id: user.id, userType: user.userType, firstName: user.firstName, lastName: user.lastName, phone: user.phone });
    // Exercise the JWT callback branch, which receives no database session/user.
    const sessionCallback = config.callbacks!.session as (args: { session: Session; token: JWT }) => Promise<Session>;
    const session = await sessionCallback({
        session: { user, expires: '2027-01-01' }, token: token!,
    });
    expect(session.user).toMatchObject({ id: user.id, userType: user.userType, firstName: user.firstName, lastName: user.lastName, phone: user.phone });
});
