import { auth } from '@/lib/auth';
import { redirect } from 'next/navigation';
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { format } from 'date-fns';
import { es } from 'date-fns/locale';
import { getAdminUsers } from '@/lib/admin/users';
import { T } from '@/components/ui/T';

const ROLE_KEYS: Record<string, string> = {
    admin: 'roleAdmin',
    instructor: 'instructorRole',
    student: 'studentRole',
};

export default async function AdminUsersPage() {
    const session = await auth();

    if (!session || !session.user || session.user.userType !== 'admin') {
        redirect('/login');
    }

    const users = await getAdminUsers();

    return (
        <div className="space-y-6">
            <div>
                <h1 className="text-3xl font-bold tracking-tight"><T k="adminUsersTitle" /></h1>
                <p className="text-muted-foreground">
                    <T k="adminUsersSubtitle" />
                </p>
            </div>

            <div className="rounded-md border overflow-x-auto">
                <Table>
                    <TableHeader>
                        <TableRow>
                            <TableHead><T k="adminTableUser" /></TableHead>
                            <TableHead><T k="adminTableRole" /></TableHead>
                            <TableHead><T k="tableStatus" /></TableHead>
                            <TableHead><T k="adminTableRegisteredAt" /></TableHead>
                        </TableRow>
                    </TableHeader>
                    <TableBody>
                        {users.map((user) => (
                            <TableRow key={user.id}>
                                <TableCell className="flex items-center gap-3">
                                    <Avatar>
                                        <AvatarImage src={user.profileImageUrl || undefined} />
                                        <AvatarFallback>{user.firstName[0]}</AvatarFallback>
                                    </Avatar>
                                    <div>
                                        <div className="font-medium">{user.firstName} {user.lastName}</div>
                                        <div className="text-sm text-muted-foreground">{user.email}</div>
                                    </div>
                                </TableCell>
                                <TableCell>
                                    <Badge variant={user.userType === 'instructor' ? 'default' : 'secondary'}>
                                        <T k={ROLE_KEYS[user.userType] ?? 'studentRole'} />
                                    </Badge>
                                </TableCell>
                                <TableCell>
                                    <Badge variant="outline">
                                        <T k="statusActive" />
                                    </Badge>
                                </TableCell>
                                <TableCell>
                                    {format(new Date(user.createdAt), "d 'de' MMMM, yyyy", { locale: es })}
                                </TableCell>
                            </TableRow>
                        ))}
                        {users.length === 0 && (
                            <TableRow>
                                <TableCell colSpan={4} className="text-center py-8 text-muted-foreground">
                                    <T k="adminUsersEmpty" />
                                </TableCell>
                            </TableRow>
                        )}
                    </TableBody>
                </Table>
            </div>
        </div>
    );
}
