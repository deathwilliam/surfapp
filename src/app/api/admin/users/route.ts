import { requireAdmin } from '@/lib/admin-middleware';
import { getAdminUsers, isUserType } from '@/lib/admin/users';
import { NextRequest, NextResponse } from 'next/server';

// GET /api/admin/users - Get all users with filters
export async function GET(request: NextRequest) {
    const authError = await requireAdmin();
    if (authError) return authError;

    try {
        const { searchParams } = new URL(request.url);
        const userType = searchParams.get('userType');
        const search = searchParams.get('search');

        if (userType !== null && !isUserType(userType)) {
            return NextResponse.json({ error: 'Tipo de usuario invalido' }, { status: 400 });
        }
        return NextResponse.json(await getAdminUsers({ userType: userType || undefined, search }));
    } catch (error) {
        console.error('Get users error:', error);
        return NextResponse.json(
            { error: 'Error al obtener usuarios' },
            { status: 500 }
        );
    }
}
