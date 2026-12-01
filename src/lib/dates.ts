export const SV_TIME_ZONE = 'America/El_Salvador';

/** Calendar today encoded as UTC midnight for comparison with Prisma @db.Date. */
export function todayInSV(now: Date = new Date()): Date {
    const parts = new Intl.DateTimeFormat('en-US', {
        timeZone: SV_TIME_ZONE, year: 'numeric', month: '2-digit', day: '2-digit',
    }).formatToParts(now);
    const part = (type: Intl.DateTimeFormatPartTypes) => parts.find(p => p.type === type)!.value;
    return new Date(`${part('year')}-${part('month')}-${part('day')}T00:00:00.000Z`);
}

export function isPastSlot(date: Date, now: Date = new Date()): boolean {
    return date.toISOString().slice(0, 10) < todayInSV(now).toISOString().slice(0, 10);
}

/** DATE/TIME columns store local calendar values, not instants. Prisma wraps
 * them in UTC Dates; formatting those wrappers in SV would subtract six hours
 * a second time. UTC here preserves the original Salvadoran date and clock. */
export function formatSlotDate(date: Date, options: Intl.DateTimeFormatOptions = {
    day: '2-digit', month: '2-digit', year: 'numeric',
}): string {
    return new Intl.DateTimeFormat('es-ES', { ...options, timeZone: 'UTC' }).format(date);
}

export function formatSlotTime(time: Date): string {
    return new Intl.DateTimeFormat('es-ES', {
        timeZone: 'UTC', hour: '2-digit', minute: '2-digit', hourCycle: 'h23',
    }).format(time);
}
