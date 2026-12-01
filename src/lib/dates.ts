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

/** True once the slot's start (DATE + TIME columns, Salvadoran wall clock)
 * is at or before the current time in El Salvador. Accepts the strings a
 * client component may receive as well as Dates. */
export function hasSlotStarted(date: Date | string, startTime: Date | string, now: Date = new Date()): boolean {
    const slotStart = `${new Date(date).toISOString().slice(0, 10)}T${new Date(startTime).toISOString().slice(11, 16)}`;
    const parts = new Intl.DateTimeFormat('en-US', {
        timeZone: SV_TIME_ZONE, year: 'numeric', month: '2-digit', day: '2-digit',
        hour: '2-digit', minute: '2-digit', hourCycle: 'h23',
    }).formatToParts(now);
    const part = (type: Intl.DateTimeFormatPartTypes) => parts.find(p => p.type === type)!.value;
    const nowInSV = `${part('year')}-${part('month')}-${part('day')}T${part('hour')}:${part('minute')}`;
    return slotStart <= nowInSV;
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

/** For date-fns `format()` (which uses the runtime's local timezone): a local
 * Date with the same calendar/clock fields as a DATE/TIME column wrapper, so
 * the output is the stored Salvadoran value on the server and in any browser. */
export function slotWallClock(value: Date | string): Date {
    const d = new Date(value);
    return new Date(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate(), d.getUTCHours(), d.getUTCMinutes());
}
