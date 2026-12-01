'use client';

import { useSession, signOut } from 'next-auth/react';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { UserType } from '@prisma/client';
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuLabel,
    DropdownMenuSeparator,
    DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { useLanguage } from '@/components/providers/LanguageProvider';

export function UserMenu() {
    const { data: session } = useSession();
    const { t } = useLanguage();

    if (!session?.user) return null;

    const user = session.user;
    const initials = `${user.firstName?.[0] || ''}${user.lastName?.[0] || ''}`;

    const dashboardLink =
        user.userType === UserType.instructor
            ? '/dashboard/instructor'
            : user.userType === UserType.admin
                ? '/dashboard/admin'
                : '/dashboard/student';

    return (
        <DropdownMenu>
            <DropdownMenuTrigger asChild>
                <Button variant="ghost" className="relative h-10 w-10 rounded-full" aria-label={t('userMenu')}>
                    <div className="flex h-full w-full items-center justify-center rounded-full bg-primary/10 text-primary font-medium">
                        {initials || 'U'}
                    </div>
                </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent className="w-56" align="end" forceMount>
                <DropdownMenuLabel className="font-normal">
                    <div className="flex flex-col space-y-1">
                        <p className="text-sm font-medium leading-none">
                            {user.firstName} {user.lastName}
                        </p>
                        <p className="text-xs leading-none text-muted-foreground">
                            {user.email}
                        </p>
                    </div>
                </DropdownMenuLabel>
                <DropdownMenuSeparator />
                <DropdownMenuItem asChild>
                    <Link href={dashboardLink}>{t('dashboard')}</Link>
                </DropdownMenuItem>
                <DropdownMenuItem asChild>
                    <Link href="/profile">{t('profile')}</Link>
                </DropdownMenuItem>
                {user.userType === UserType.student && (
                    <>
                        <DropdownMenuItem asChild>
                            <Link href="/search" className="font-medium text-primary">
                                {t('newBooking')}
                            </Link>
                        </DropdownMenuItem>
                        <DropdownMenuItem asChild>
                            <Link href="/bookings">{t('myBookings')}</Link>
                        </DropdownMenuItem>
                    </>
                )}
                <DropdownMenuSeparator />
                <DropdownMenuItem
                    className="text-destructive focus:text-destructive"
                    onClick={() => signOut({ callbackUrl: '/' })}
                >
                    {t('logout')}
                </DropdownMenuItem>
            </DropdownMenuContent>
        </DropdownMenu>
    );
}
