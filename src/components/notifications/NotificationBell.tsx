'use client';

import { useCallback, useState } from 'react';
import { Bell } from 'lucide-react';
import { useVisibilityPolling } from '@/hooks/useVisibilityPolling';
import { Button } from '@/components/ui/button';
import {
    Popover,
    PopoverContent,
    PopoverTrigger,
} from '@/components/ui/popover';
import { Badge } from '@/components/ui/badge';
import Link from 'next/link';
import { formatDistanceToNow } from 'date-fns';
import { enUS, es } from 'date-fns/locale';

import { useSession } from 'next-auth/react';
import { useLanguage } from '@/components/providers/LanguageProvider';

interface Notification {
    id: string;
    type: string;
    title: string;
    message: string;
    isRead: boolean;
    createdAt: Date;
    relatedEntityType: string | null;
    relatedEntityId: string | null;
}

export function NotificationBell() {
    const { data: session } = useSession();
    const { t, language } = useLanguage();
    const [notifications, setNotifications] = useState<Notification[]>([]);
    const [unreadCount, setUnreadCount] = useState(0);
    const [isOpen, setIsOpen] = useState(false);

    const fetchNotifications = useCallback(async () => {
        try {
            const response = await fetch('/api/notifications');
            if (response.ok) {
                const data = await response.json();
                setNotifications(data.slice(0, 5));
                setUnreadCount(data.filter((n: Notification) => !n.isRead).length);
            }
        } catch (error) {
            console.error('Error fetching notifications:', error);
        }
    }, []);

    useVisibilityPolling(fetchNotifications, 60_000, Boolean(session?.user?.id));

    const markAsRead = async (id: string) => {
        try {
            await fetch(`/api/notifications/${id}/read`, { method: 'PATCH' });
            fetchNotifications();
        } catch (error) {
            console.error('Error marking as read:', error);
        }
    };

    const handleNotificationClick = (notification: Notification) => {
        if (!notification.isRead) {
            markAsRead(notification.id);
        }
        setIsOpen(false);
    };

    return (
        <Popover open={isOpen} onOpenChange={setIsOpen}>
            <PopoverTrigger asChild>
                <Button variant="ghost" size="icon" className="relative h-10 w-10" aria-label={t('notificationsTitle')}>
                    <Bell className="h-5 w-5" />
                    {unreadCount > 0 && (
                        <Badge
                            variant="destructive"
                            className="absolute -top-1 -right-1 h-5 w-5 rounded-full p-0 flex items-center justify-center text-xs"
                        >
                            {unreadCount > 9 ? '9+' : unreadCount}
                        </Badge>
                    )}
                </Button>
            </PopoverTrigger>
            <PopoverContent className="w-80 p-0" align="end">
                <div className="flex items-center justify-between border-b px-4 py-3">
                    <h3 className="font-semibold">{t('notificationsTitle')}</h3>
                    {unreadCount > 0 && (
                        <Badge variant="secondary">{unreadCount} {t('notificationsNew')}</Badge>
                    )}
                </div>
                <div className="max-h-[400px] overflow-y-auto">
                    {notifications.length === 0 ? (
                        <div className="p-8 text-center text-sm text-muted-foreground">
                            {t('notificationsEmpty')}
                        </div>
                    ) : (
                        notifications.map((notification) => {
                            let href = '#';
                            if (notification.relatedEntityType === 'booking') {
                                if (notification.type === 'new_message') {
                                    href = `/bookings/${notification.relatedEntityId}/chat`;
                                } else {
                                    const userType = session?.user?.userType?.toLowerCase();
                                    if (userType === 'instructor') {
                                        href = '/dashboard/instructor/bookings';
                                    } else {
                                        href = '/bookings';
                                    }
                                }
                            }

                            return (
                                <Link
                                    key={notification.id}
                                    href={href}
                                    className={`block border-b p-4 hover:bg-muted/50 cursor-pointer transition-colors ${!notification.isRead ? 'bg-muted/60' : ''
                                        }`}
                                    onClick={() => handleNotificationClick(notification)}
                                >
                                    <div className="flex items-start justify-between gap-2">
                                        <div className="flex-1">
                                            <p className="text-sm font-medium">{notification.title}</p>
                                            <p className="text-sm text-muted-foreground mt-1">
                                                {notification.message}
                                            </p>
                                            <p className="text-xs text-muted-foreground mt-2">
                                                {formatDistanceToNow(new Date(notification.createdAt), {
                                                    addSuffix: true,
                                                    locale: language === 'es' ? es : enUS,
                                                })}
                                            </p>
                                        </div>
                                        {!notification.isRead && (
                                            <div className="h-2 w-2 rounded-full bg-primary flex-shrink-0 mt-1" />
                                        )}
                                    </div>
                                </Link>
                            );
                        })
                    )}
                </div>
            </PopoverContent>
        </Popover>
    );
}
