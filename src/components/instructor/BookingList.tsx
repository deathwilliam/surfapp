'use client';

import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from '@/components/ui/table';
import { formatSlotDate, formatSlotTime } from '@/lib/dates';
import { BookingStatus } from '@/lib/enums';
import { BookingActions } from '@/components/booking/BookingActions';
import { BookingStatusBadge } from '@/components/booking/BookingStatusBadge';
import { useLanguage } from '@/components/providers/LanguageProvider';

interface Booking {
    id: string;
    bookingDate: Date;
    startTime: Date;
    endTime: Date;
    status: BookingStatus;
    cancellationReason: string | null;
    student: {
        firstName: string;
        lastName: string;
        email: string | null;
    };
    location: {
        name: string;
    };
}

interface BookingListProps {
    bookings: Booking[];
}

export function BookingList({ bookings }: BookingListProps) {
    const { t } = useLanguage();

    if (bookings.length === 0) {
        return (
            <div className="text-center py-12 border rounded-lg bg-muted/10">
                <p className="text-muted-foreground">{t('instructorNoBookingsRecorded')}</p>
            </div>
        );
    }

    return (
        <div className="rounded-md border overflow-x-auto">
            <Table>
                <TableHeader>
                    <TableRow>
                        <TableHead>{t('tableStudent')}</TableHead>
                        <TableHead>{t('tableDateTime')}</TableHead>
                        <TableHead>{t('tableLocation')}</TableHead>
                        <TableHead>{t('tableStatus')}</TableHead>
                        <TableHead className="text-right">{t('tableActions')}</TableHead>
                    </TableRow>
                </TableHeader>
                <TableBody>
                    {bookings.map((booking) => (
                        <TableRow key={booking.id}>
                            <TableCell>
                                <div className="flex flex-col">
                                    <span className="font-medium">
                                        {`${booking.student.firstName} ${booking.student.lastName}`}
                                    </span>
                                    <span className="text-xs text-muted-foreground">
                                        {booking.student.email}
                                    </span>
                                </div>
                            </TableCell>
                            <TableCell>
                                <div className="flex flex-col">
                                    <span className="font-medium">
                                        {/* bookingDate is the class day; startTime is a TIME
                                            column (1970-01-01), so it cannot give the date. */}
                                        {formatSlotDate(new Date(booking.bookingDate), {
                                            day: 'numeric',
                                            month: 'long',
                                        })}
                                    </span>
                                    <span className="text-xs text-muted-foreground">
                                        {formatSlotTime(new Date(booking.startTime))} -{' '}
                                        {formatSlotTime(new Date(booking.endTime))}
                                    </span>
                                </div>
                            </TableCell>
                            <TableCell>{booking.location.name}</TableCell>
                            <TableCell>
                                <BookingStatusBadge status={booking.status} />
                            </TableCell>
                            <TableCell className="text-right">
                                <div className="flex justify-end">
                                    <BookingActions
                                        bookingId={booking.id}
                                        currentStatus={booking.status}
                                        isInstructor={true}
                                        cancellationReason={booking.cancellationReason}
                                    />
                                </div>
                            </TableCell>
                        </TableRow>
                    ))}
                </TableBody>
            </Table>
        </div>
    );
}
