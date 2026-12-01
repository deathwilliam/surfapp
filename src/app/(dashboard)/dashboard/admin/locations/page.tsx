import { auth } from '@/lib/auth';
import prisma from '@/lib/prisma';
import { Button } from '@/components/ui/button';
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from '@/components/ui/table';
import { Plus, Pencil, Trash2, MapPin } from 'lucide-react';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { deleteLocation } from './actions';
import { T } from '@/components/ui/T';

export default async function AdminLocationsPage() {
    const session = await auth();
    if (session?.user?.userType !== 'admin') {
        redirect('/dashboard');
    }

    const locations = await prisma.location.findMany({
        orderBy: { createdAt: 'desc' },
    });

    return (
        <div className="space-y-6 p-6">
            <div className="flex items-center justify-between">
                <div>
                    <h1 className="text-3xl font-bold tracking-tight"><T k="adminLocationsTitle" /></h1>
                    <p className="text-muted-foreground">
                        <T k="adminLocationsSubtitle" />
                    </p>
                </div>
                <Link href="/dashboard/admin/locations/new">
                    <Button>
                        <Plus className="mr-2 h-4 w-4" />
                        <T k="adminNewLocation" />
                    </Button>
                </Link>
            </div>

            <div className="border rounded-lg">
                <Table>
                    <TableHeader>
                        <TableRow>
                            <TableHead><T k="adminTableName" /></TableHead>
                            <TableHead><T k="adminTableCity" /></TableHead>
                            <TableHead><T k="adminTableCountry" /></TableHead>
                            <TableHead><T k="tableStatus" /></TableHead>
                            <TableHead className="text-right"><T k="tableActions" /></TableHead>
                        </TableRow>
                    </TableHeader>
                    <TableBody>
                        {locations.map((location) => (
                            <TableRow key={location.id}>
                                <TableCell className="font-medium">
                                    <div className="flex items-center gap-2">
                                        <MapPin className="h-4 w-4 text-muted-foreground" />
                                        {location.name}
                                    </div>
                                </TableCell>
                                <TableCell>{location.city}</TableCell>
                                <TableCell>{location.country}</TableCell>
                                <TableCell>
                                    <span
                                        className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ${location.isActive
                                            ? 'bg-green-100 text-green-800'
                                            : 'bg-red-100 text-red-800'
                                            }`}
                                    >
                                        {location.isActive ? <T k="statusActive" /> : <T k="statusInactive" />}
                                    </span>
                                </TableCell>
                                <TableCell className="text-right">
                                    <div className="flex justify-end gap-2">
                                        <Link href={`/dashboard/admin/locations/${location.id}`}>
                                            <Button variant="ghost" size="icon">
                                                <Pencil className="h-4 w-4" />
                                            </Button>
                                        </Link>
                                        <form action={async () => {
                                            'use server';
                                            await deleteLocation(location.id);
                                        }}>
                                            <Button variant="ghost" size="icon" className="text-destructive">
                                                <Trash2 className="h-4 w-4" />
                                            </Button>
                                        </form>
                                    </div>
                                </TableCell>
                            </TableRow>
                        ))}
                        {locations.length === 0 && (
                            <TableRow>
                                <TableCell colSpan={5} className="text-center py-8 text-muted-foreground">
                                    <T k="adminLocationsEmpty" />
                                </TableCell>
                            </TableRow>
                        )}
                    </TableBody>
                </Table>
            </div>
        </div>
    );
}
