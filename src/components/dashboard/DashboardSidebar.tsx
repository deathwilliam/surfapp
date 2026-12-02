'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { cn } from '@/lib/utils';
import {
    LayoutDashboard,
    User,
    Calendar,
    MessageSquare,
    Shield,
    Users,
    BarChart,
    MapPin,
    BookOpen
} from 'lucide-react';
import { useSession } from 'next-auth/react';
import { UserType } from '@/lib/enums';
import { useCallback, useState } from 'react';
import { Badge } from '@/components/ui/badge';
import { useLanguage } from '@/components/providers/LanguageProvider';
import { useVisibilityPolling } from '@/hooks/useVisibilityPolling';

export function DashboardSidebar() {
    const pathname = usePathname();
    const { data: session } = useSession();
    const userType = session?.user?.userType;
    const { t } = useLanguage();
    const [unreadMessages, setUnreadMessages] = useState(0);

    const fetchUnread = useCallback(async () => {
        try {
            const res = await fetch('/api/messages/unread');
            if (res.ok) {
                const data = await res.json();
                setUnreadMessages(data.count);
            }
        } catch (e) {
            console.error(e);
        }
    }, []);

    useVisibilityPolling(fetchUnread, 30_000, Boolean(session?.user?.id));

    const instructorLinks = [
        { href: '/dashboard/instructor', label: t('dashboard'), icon: LayoutDashboard },
        { href: '/dashboard/instructor/bookings', label: t('myClasses'), icon: BookOpen },
        { href: '/dashboard/instructor/profile', label: t('profile'), icon: User },
        { href: '/dashboard/instructor/availability', label: t('availability'), icon: Calendar },
        { href: '/dashboard/messages', label: t('messages'), icon: MessageSquare },
    ];

    const studentLinks = [
        { href: '/dashboard/student', label: t('dashboard'), icon: LayoutDashboard },
        { href: '/bookings', label: t('myBookings'), icon: Calendar },
        { href: '/dashboard/messages', label: t('messages'), icon: MessageSquare },
    ];

    const adminLinks = [
        { href: '/dashboard/admin', label: t('adminPanel'), icon: BarChart },
        { href: '/dashboard/admin/users', label: t('adminUsers'), icon: Users },
        { href: '/dashboard/admin/instructors', label: t('adminInstructors'), icon: Shield },
        { href: '/dashboard/admin/locations', label: t('adminLocations'), icon: MapPin },
    ];

    let links = studentLinks;
    if (userType === UserType.instructor) {
        links = instructorLinks;
    } else if (userType === 'admin') {
        links = adminLinks;
    }

    return (
        <aside className="w-64 border-r border-sidebar-border bg-sidebar text-sidebar-foreground hidden md:block">
            <div className="p-6">
                <h2 className="text-lg font-semibold text-sidebar-foreground/80 mb-6 px-2">{t('sidebarMenu')}</h2>
                <nav className="space-y-1">
                    {links.map((link) => {
                        const Icon = link.icon;
                        const isActive = pathname === link.href;
                        const isMessageLink = link.href === '/dashboard/messages';

                        return (
                            <Link
                                key={link.href}
                                href={link.href}
                                className={cn(
                                    "flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors duration-200 relative",
                                    isActive
                                        ? "bg-sidebar-accent text-sidebar-accent-foreground shadow-sm"
                                        : "text-sidebar-foreground/75 hover:bg-sidebar-accent hover:text-sidebar-accent-foreground"
                                )}
                            >
                                <Icon className="h-4 w-4" />
                                <span className="flex-1">{link.label}</span>
                                {isMessageLink && unreadMessages > 0 && (
                                    <Badge variant="destructive" className="h-5 w-5 rounded-full p-0 flex items-center justify-center text-xs">
                                        {unreadMessages > 9 ? '9+' : unreadMessages}
                                    </Badge>
                                )}
                            </Link>
                        );
                    })}
                </nav>
            </div>
        </aside>
    );
}
