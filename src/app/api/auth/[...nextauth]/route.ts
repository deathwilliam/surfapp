import { handlers } from '@/lib/auth';
import { NextRequest, NextResponse } from 'next/server';
import { getClientIp, LIMITS, rateLimit } from '@/lib/rate-limit';

export const { GET } = handlers;

// Credentials login is rate limited per IP and per email (brute force).
// The 429 body keeps the shape next-auth's signIn() expects ({ url }), so
// the login page receives error=RateLimited instead of a parse failure.
export async function POST(req: NextRequest) {
    if (req.nextUrl.pathname.endsWith('/callback/credentials')) {
        const form = await req.clone().formData().catch(() => null);
        const email = String(form?.get('email') ?? '').trim().toLowerCase();

        const byIp = await rateLimit(
            `login:ip:${getClientIp(req)}`,
            LIMITS.loginPerIp.limit,
            LIMITS.loginPerIp.window
        );
        const byEmail = email
            ? await rateLimit(`login:email:${email}`, LIMITS.loginPerEmail.limit, LIMITS.loginPerEmail.window)
            : byIp;

        const blocked = !byIp.ok ? byIp : !byEmail.ok ? byEmail : null;
        if (blocked) {
            return NextResponse.json(
                { url: new URL('/login?error=RateLimited', req.nextUrl.origin).toString() },
                { status: 429, headers: { 'Retry-After': String(blocked.retryAfterSeconds) } }
            );
        }
    }

    return handlers.POST(req);
}
