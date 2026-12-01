import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { seedDemo } from '@/lib/demo-seed';
import { timingSafeEqual } from 'crypto';

// This endpoint WIPES the whole database. It is off unless SEED_KEY is set,
// and in production it also needs ALLOW_PROD_SEED=true. There is no default
// key: the old one was committed to a public repo.
function isSeedAllowed(provided: string | null): boolean {
    const key = process.env.SEED_KEY;
    if (!key || !provided) return false;
    if (process.env.NODE_ENV === 'production' && process.env.ALLOW_PROD_SEED !== 'true') return false;
    const a = Buffer.from(provided);
    const b = Buffer.from(key);
    return a.length === b.length && timingSafeEqual(a, b);
}

export async function POST(req: NextRequest) {
    try {
        if (!isSeedAllowed(req.headers.get('x-seed-key'))) {
            return NextResponse.json({ error: 'Not found' }, { status: 404 });
        }

        const stats = await seedDemo(prisma, 'api');

        return NextResponse.json({
            success: true,
            message: 'Database seeded successfully',
            stats,
        });
    } catch (error) {
        console.error('❌ Error seeding database:', error);
        return NextResponse.json(
            {
                error: 'Failed to seed database',
                details: error instanceof Error ? error.message : String(error),
            },
            { status: 500 }
        );
    }
}
