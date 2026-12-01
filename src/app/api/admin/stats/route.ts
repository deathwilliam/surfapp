import { requireAdmin } from '@/lib/admin-middleware';
import { getAdminStats } from '@/lib/admin/stats';
import { NextResponse } from 'next/server';

// GET /api/admin/stats - Get platform statistics
export async function GET() {
    const authError = await requireAdmin();
    if (authError) return authError;

    try {
        return NextResponse.json(await getAdminStats());
    } catch (error) {
        console.error('Get stats error:', error);
        return NextResponse.json(
            { error: 'Error al obtener estadísticas' },
            { status: 500 }
        );
    }
}
