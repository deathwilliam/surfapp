import { BookingStatus } from '@/lib/enums';
import { Badge } from '@/components/ui/badge';
import { T } from '@/components/ui/T';

interface BookingStatusBadgeProps {
    status: BookingStatus;
}

export function BookingStatusBadge({ status }: BookingStatusBadgeProps) {
    const statusConfig = {
        [BookingStatus.pending]: {
            labelKey: 'statusPending',
            className: 'bg-yellow-100 text-yellow-800 border-yellow-300',
        },
        [BookingStatus.confirmed]: {
            labelKey: 'statusConfirmed',
            className: 'bg-green-100 text-green-800 border-green-300',
        },
        [BookingStatus.cancelled]: {
            labelKey: 'statusCancelled',
            className: 'bg-red-100 text-red-800 border-red-300',
        },
        [BookingStatus.completed]: {
            labelKey: 'statusCompleted',
            className: 'bg-blue-100 text-blue-800 border-blue-300',
        },
        [BookingStatus.no_show]: {
            labelKey: 'statusNoShow',
            className: 'bg-gray-100 text-gray-800 border-gray-300',
        },
    };

    const config = statusConfig[status];

    return (
        <Badge variant="outline" className={config.className}>
            <T k={config.labelKey} />
        </Badge>
    );
}
