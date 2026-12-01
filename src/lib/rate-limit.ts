import prisma from '@/lib/prisma';
import { NextResponse } from 'next/server';

export type RateLimitResult = {
    ok: boolean;
    remaining: number;
    retryAfterSeconds: number;
};

// Fixed-window counter in Postgres (table rate_limits). An in-memory limiter
// would reset on every serverless instance, so it would not limit anything.
// One atomic upsert per call; fails open if the database errors, so an
// outage of this table never locks users out.
export async function rateLimit(
    key: string,
    limit: number,
    windowSeconds: number
): Promise<RateLimitResult> {
    try {
        const rows = await prisma.$queryRaw<{ count: number; retry_after: number }[]>`
            INSERT INTO rate_limits (key, window_start, count)
            VALUES (${key}, now(), 1)
            ON CONFLICT (key) DO UPDATE SET
                count = CASE
                    WHEN rate_limits.window_start <= now() - (${windowSeconds} * interval '1 second') THEN 1
                    ELSE rate_limits.count + 1
                END,
                window_start = CASE
                    WHEN rate_limits.window_start <= now() - (${windowSeconds} * interval '1 second') THEN now()
                    ELSE rate_limits.window_start
                END
            RETURNING
                count,
                GREATEST(
                    0,
                    CEIL(EXTRACT(EPOCH FROM (window_start + (${windowSeconds} * interval '1 second') - now())))
                )::int AS retry_after
        `;

        // Housekeeping: drop stale counters now and then.
        if (Math.random() < 0.01) {
            await prisma.$executeRaw`DELETE FROM rate_limits WHERE window_start < now() - interval '1 day'`;
        }

        const { count, retry_after } = rows[0];
        return {
            ok: count <= limit,
            remaining: Math.max(0, limit - count),
            retryAfterSeconds: retry_after,
        };
    } catch (error) {
        console.error('rateLimit failed, allowing request:', error);
        return { ok: true, remaining: limit, retryAfterSeconds: 0 };
    }
}

// On Vercel, x-forwarded-for is set by the platform (first entry = client).
export function getClientIp(req: Request): string {
    const forwarded = req.headers.get('x-forwarded-for');
    if (forwarded) return forwarded.split(',')[0].trim();
    return req.headers.get('x-real-ip') ?? 'unknown';
}

export function tooManyRequests(result: RateLimitResult, message = 'Demasiadas solicitudes. Intenta más tarde.') {
    return NextResponse.json(
        { error: message },
        { status: 429, headers: { 'Retry-After': String(result.retryAfterSeconds) } }
    );
}

// Limits per action. Windows in seconds.
export const LIMITS = {
    loginPerIp: { limit: 30, window: 15 * 60 },
    loginPerEmail: { limit: 10, window: 15 * 60 },
    registerPerIp: { limit: 5, window: 60 * 60 },
    chatPerUser: { limit: 30, window: 60 * 60 },
    messagesPerUser: { limit: 60, window: 60 },
} as const;
