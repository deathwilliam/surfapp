'use client';

import { useCallback, useState, useEffect } from 'react';
import { Calendar } from '@/components/ui/calendar';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { toast } from 'sonner';
import { format, startOfDay } from 'date-fns';
import { formatSlotTime } from '@/lib/dates';
import { enUS, es } from 'date-fns/locale';
import { Loader2, Trash2, Plus } from 'lucide-react';
import { useLanguage } from '@/components/providers/LanguageProvider';
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@/components/ui/select';

interface TimeSlot {
    id: string;
    startTime: string;
    endTime: string;
    isAvailable: boolean;
    location: {
        id: string;
        name: string;
    };
}

interface Location {
    id: string;
    name: string;
}

interface AvailabilityManagerProps {
    locations: Location[];
}

export function AvailabilityManager({ locations }: AvailabilityManagerProps) {
    const { t, language } = useLanguage();
    const [date, setDate] = useState<Date | undefined>(new Date());
    const [slots, setSlots] = useState<TimeSlot[]>([]);
    const [isLoading, setIsLoading] = useState(false);
    const [loadError, setLoadError] = useState(false);
    const [isSaving, setIsSaving] = useState(false);

    // New slot state
    const [startHour, setStartHour] = useState('09:00');
    const [duration, setDuration] = useState('60'); // minutes
    const [locationId, setLocationId] = useState<string>(locations[0]?.id || '');

    const fetchSlots = useCallback(async (selectedDate: Date) => {
        setIsLoading(true);
        setLoadError(false);
        try {
            // Slot dates are calendar days (DATE column): ask for that exact
            // day. Local-midnight ISO strings shifted the range by the UTC
            // offset and returned the next day's slots.
            const day = format(selectedDate, 'yyyy-MM-dd');
            const start = day;
            const end = day;

            const response = await fetch(
                `/api/instructor/availability?start=${start}&end=${end}`
            );

            if (!response.ok) throw new Error(t('availabilityLoadError'));

            const data = await response.json();
            setSlots(data);
        } catch (error) {
            setLoadError(true);
            toast.error(t('availabilityLoadError'));
            console.error(error);
        } finally {
            setIsLoading(false);
        }
    }, [t]);

    useEffect(() => {
        if (date) {
            void fetchSlots(date);
        }
    }, [date, fetchSlots]);

    async function handleAddSlot() {
        if (!date || !locationId) return;
        setIsSaving(true);

        try {
            const [hours, minutes] = startHour.split(':').map(Number);
            const totalMinutes = hours * 60 + minutes + parseInt(duration, 10);
            const endHourStr = `${String(Math.floor(totalMinutes / 60) % 24).padStart(2, '0')}:${String(totalMinutes % 60).padStart(2, '0')}`;

            const response = await fetch('/api/instructor/availability', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    date: format(date, 'yyyy-MM-dd'),
                    locationId,
                    timeSlots: [
                        {
                            startTime: startHour,
                            endTime: endHourStr,
                        },
                    ],
                }),
            });

            if (!response.ok) {
                const data = await response.json().catch(() => null);
                throw new Error(data?.error || t('availabilitySaveError'));
            }

            toast.success(t('availabilityAdded'));
            fetchSlots(date);
        } catch (error) {
            toast.error(error instanceof Error ? error.message : t('availabilitySaveError'));
        } finally {
            setIsSaving(false);
        }
    }

    async function handleDeleteSlot(id: string) {
        try {
            const response = await fetch(`/api/instructor/availability?id=${id}`, {
                method: 'DELETE',
            });

            if (!response.ok) {
                const data = await response.json();
                throw new Error(data.error || t('availabilityDeleteError'));
            }

            toast.success(t('availabilityDeleted'));
            if (date) fetchSlots(date);
        } catch (error) {
            toast.error(error instanceof Error ? error.message : t('availabilityDeleteError'));
        }
    }

    // Generate time options (06:00 to 20:00)
    const timeOptions = [];
    for (let i = 6; i <= 20; i++) {
        const hour = i.toString().padStart(2, '0');
        timeOptions.push(`${hour}:00`);
        timeOptions.push(`${hour}:30`);
    }

    return (
        <div className="grid gap-6 md:grid-cols-[300px_1fr]">
            <Card className="border-border shadow-sm">
                <CardContent className="p-4 flex justify-center overflow-x-auto">
                    <Calendar
                        mode="single"
                        selected={date}
                        onSelect={setDate}
                        locale={language === 'es' ? es : enUS}
                        className="rounded-md border"
                        disabled={(date) => date < startOfDay(new Date())}
                    />
                </CardContent>
            </Card>

            <div className="space-y-6">
                <Card className="border-border shadow-sm">
                    <CardHeader>
                        <CardTitle>
                            {date
                                ? format(date, language === 'es' ? "d 'de' MMMM, yyyy" : 'MMMM d, yyyy', {
                                    locale: language === 'es' ? es : enUS,
                                })
                                : t('selectDate')}
                        </CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-6">
                        <div className="flex flex-wrap items-end gap-4 rounded-lg border border-border bg-muted/40 p-4">
                            <div className="space-y-2">
                                <label className="text-sm font-medium">{t('availabilityLocationLabel')}</label>
                                <Select value={locationId} onValueChange={setLocationId}>
                                    <SelectTrigger className="w-[160px]">
                                        <SelectValue />
                                    </SelectTrigger>
                                    <SelectContent>
                                        {locations.map((location) => (
                                            <SelectItem key={location.id} value={location.id}>
                                                {location.name}
                                            </SelectItem>
                                        ))}
                                    </SelectContent>
                                </Select>
                            </div>

                            <div className="space-y-2">
                                <label className="text-sm font-medium">{t('availabilityStartTimeLabel')}</label>
                                <Select value={startHour} onValueChange={setStartHour}>
                                    <SelectTrigger className="w-[120px]">
                                        <SelectValue />
                                    </SelectTrigger>
                                    <SelectContent>
                                        {timeOptions.map((time) => (
                                            <SelectItem key={time} value={time}>
                                                {time}
                                            </SelectItem>
                                        ))}
                                    </SelectContent>
                                </Select>
                            </div>

                            <div className="space-y-2">
                                <label className="text-sm font-medium">{t('availabilityDurationLabel')}</label>
                                <Select value={duration} onValueChange={setDuration}>
                                    <SelectTrigger className="w-[120px]">
                                        <SelectValue />
                                    </SelectTrigger>
                                    <SelectContent>
                                        <SelectItem value="60">{t('duration1Hour')}</SelectItem>
                                        <SelectItem value="90">{t('duration15Hours')}</SelectItem>
                                        <SelectItem value="120">{t('duration2Hours')}</SelectItem>
                                    </SelectContent>
                                </Select>
                            </div>

                            <Button onClick={handleAddSlot} disabled={!date || !locationId || isSaving}>
                                {isSaving ? (
                                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                                ) : (
                                    <Plus className="mr-2 h-4 w-4" />
                                )}
                                {t('availabilityAddSlot')}
                            </Button>
                        </div>

                        <div className="space-y-4">
                            <h2 className="font-medium">{t('availabilityAvailableSlots')}</h2>
                            {isLoading ? (
                                <div role="status" aria-live="polite" className="flex justify-center p-8">
                                    <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
                                </div>
                            ) : loadError ? (
                                <div className="flex flex-col items-center gap-3 py-8 text-center">
                                    <p className="text-sm text-destructive">{t('availabilityLoadError')}</p>
                                    {date && (
                                        <Button variant="outline" size="sm" onClick={() => void fetchSlots(date)}>
                                            {t('retry')}
                                        </Button>
                                    )}
                                </div>
                            ) : slots.length === 0 ? (
                                <p className="text-center text-muted-foreground py-8">
                                    {t('instructorAvailabilityEmpty')}
                                </p>
                            ) : (
                                <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                                    {slots.map((slot) => (
                                        <div
                                            key={slot.id}
                                            className={`flex items-center justify-between rounded-md border p-3 ${!slot.isAvailable ? 'bg-muted opacity-70' : 'bg-card'
                                                }`}
                                        >
                                            <div className="flex flex-col">
                                                <span className="font-medium">
                                                    {formatSlotTime(new Date(slot.startTime))} -{' '}
                                                    {formatSlotTime(new Date(slot.endTime))}
                                                </span>
                                                <span className="text-xs text-muted-foreground">
                                                    {slot.location.name}
                                                </span>
                                                {!slot.isAvailable && (
                                                    <span className="text-xs text-secondary font-medium">
                                                        {t('availabilityBookedBadge')}
                                                    </span>
                                                )}
                                            </div>
                                            {slot.isAvailable && (
                                                <Button
                                                    variant="ghost"
                                                    size="icon"
                                                    aria-label={t('availabilityDeleteAria')}
                                                    className="h-10 w-10 text-destructive hover:text-destructive/90"
                                                    onClick={() => handleDeleteSlot(slot.id)}
                                                >
                                                    <Trash2 className="h-4 w-4" />
                                                </Button>
                                            )}
                                        </div>
                                    ))}
                                </div>
                            )}
                        </div>
                    </CardContent>
                </Card>
            </div>
        </div>
    );
}
