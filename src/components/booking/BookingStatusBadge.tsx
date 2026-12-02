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
            variant: 'outline' as const,
            className: 'border-border text-foreground',
        },
        [BookingStatus.confirmed]: {
            labelKey: 'statusConfirmed',
            variant: 'default' as const,
            className: '',
        },
        [BookingStatus.cancelled]: {
            labelKey: 'statusCancelled',
            variant: 'destructive' as const,
            className: '',
        },
        [BookingStatus.completed]: {
            labelKey: 'statusCompleted',
            variant: 'secondary' as const,
            className: '',
        },
        [BookingStatus.no_show]: {
            labelKey: 'statusNoShow',
            variant: 'outline' as const,
            className: 'border-border text-muted-foreground',
        },
    };

    const config = statusConfig[status];

    return (
        <Badge variant={config.variant} className={config.className}>
            <T k={config.labelKey} />
        </Badge>
    );
}
