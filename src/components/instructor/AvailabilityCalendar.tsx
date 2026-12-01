'use client';

import { useState } from 'react';
import { Calendar } from '@/components/ui/calendar';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { format, isSameDay } from 'date-fns';
import { es, enUS } from 'date-fns/locale';
import { CalendarDays, Clock, CalendarCheck } from 'lucide-react';
import { useLanguage } from '@/components/providers/LanguageProvider';
import { hasSlotStarted, slotWallClock, todayInSV } from '@/lib/dates';

interface TimeSlot {
    id: string;
    date: Date;
    startTime: Date;
    endTime: Date;
    isAvailable: boolean;
    maxStudents: number;
    currentBookings: number;
}

interface AvailabilityCalendarProps {
    slots: TimeSlot[];
    onSelectSlot: (slot: TimeSlot) => void;
}

export function AvailabilityCalendar({
    slots,
    onSelectSlot,
}: AvailabilityCalendarProps) {
    // slot.date is a DATE column wrapped as UTC midnight. `new Date(slot.date)`
    // in a UTC-6 browser lands on the previous day, so the calendar showed every
    // slot one day early and students booked the day after the one they picked.
    // The day picker works in local time: compare through slotWallClock().
    const bookableSlots = slots.filter(
        (slot) =>
            slot.isAvailable &&
            slot.currentBookings < slot.maxStudents &&
            !hasSlotStarted(slot.date, slot.startTime)
    );

    const [date, setDate] = useState<Date | undefined>(() =>
        bookableSlots.length > 0 ? slotWallClock(bookableSlots[0].date) : slotWallClock(todayInSV())
    );
    const { t, language } = useLanguage();
    const dateLocale = language === 'es' ? es : enUS;
    const firstBookableDay = slotWallClock(todayInSV());

    // Filter slots for the selected date
    const dailySlots = bookableSlots
        .filter((slot) => date && isSameDay(slotWallClock(slot.date), date))
        .sort((a, b) => new Date(a.startTime).getTime() - new Date(b.startTime).getTime());

    // Get days with available slots for highlighting
    const availableDays = bookableSlots.map((slot) => slotWallClock(slot.date));

    return (
        <div className="space-y-6">
            <Card className="overflow-hidden border-cyan-200">
                <CardHeader className="bg-gradient-to-r from-cyan-500 to-blue-600 text-white">
                    <CardTitle className="flex items-center gap-2">
                        <CalendarDays className="h-5 w-5" />
                        {t('selectDate')}
                    </CardTitle>
                </CardHeader>
                <CardContent className="flex justify-center overflow-x-auto p-6 sm:p-8">
                    <Calendar
                        mode="single"
                        selected={date}
                        onSelect={setDate}
                        locale={dateLocale}
                        disabled={(day) => day < firstBookableDay}
                        modifiers={{
                            available: availableDays,
                        }}
                        modifiersStyles={{
                            available: {
                                fontWeight: 'bold',
                                textDecoration: 'underline',
                                color: 'var(--primary)',
                            },
                        }}
                        className="rounded-md border border-cyan-100"
                    />
                </CardContent>
            </Card>

            <Card className="overflow-hidden border-cyan-200">
                <CardHeader className="bg-gradient-to-r from-cyan-500 to-blue-600 text-white">
                    <CardTitle className="flex items-center gap-2">
                        <Clock className="h-5 w-5" />
                        {date ? format(date, language === 'es' ? "d 'de' MMMM" : "MMMM d", { locale: dateLocale }) : t('schedules')}
                    </CardTitle>
                </CardHeader>
                <CardContent className="p-6 sm:p-8">
                    {dailySlots.length > 0 ? (
                        <div className="grid grid-cols-2 gap-2">
                            {dailySlots.map((slot) => (
                                <Button
                                    key={slot.id}
                                    variant="outline"
                                    className="w-full border-cyan-200 hover:bg-cyan-50 hover:border-cyan-500 hover:text-cyan-700 transition-all"
                                    onClick={() => onSelectSlot(slot)}
                                >
                                    <CalendarCheck className="mr-2 h-4 w-4" />
                                    {(() => {
                                        const d = new Date(slot.startTime);
                                        const h = d.getUTCHours().toString().padStart(2, '0');
                                        const m = d.getUTCMinutes().toString().padStart(2, '0');
                                        return `${t('bookAt')} ${h}:${m}`;
                                    })()}
                                </Button>
                            ))}
                        </div>
                    ) : (
                        <div className="flex flex-col items-center justify-center py-8 text-center">
                            <div className="mb-3 rounded-full bg-cyan-50 p-3">
                                <Clock className="h-6 w-6 text-cyan-600" />
                            </div>
                            <p className="text-sm font-medium text-muted-foreground">
                                {t('noSchedules')}
                            </p>
                            <p className="mt-1 text-xs text-muted-foreground">
                                {t('selectOtherDate')}
                            </p>
                        </div>
                    )}
                </CardContent>
            </Card>
        </div>
    );
}
