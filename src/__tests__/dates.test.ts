// @vitest-environment node
import { describe, expect, it } from 'vitest';
import { format } from 'date-fns';
import { formatSlotDate, formatSlotTime, isPastSlot, slotWallClock, todayInSV } from '@/lib/dates';

describe('Salvadoran calendar dates and SQL wall times', () => {
    it.each([
        ['2026-11-30T23:59:59Z', '2026-11-30'],
        ['2026-12-01T00:00:00Z', '2026-11-30'],
        ['2026-12-01T05:59:59Z', '2026-11-30'],
        ['2026-12-01T06:00:00Z', '2026-12-01'],
        ['2027-01-01T00:00:00Z', '2026-12-31'],
        ['2027-01-01T06:00:00Z', '2027-01-01'],
    ])('at %s today is %s', (instant, expected) => {
        expect(todayInSV(new Date(instant)).toISOString()).toBe(`${expected}T00:00:00.000Z`);
    });
    it('keeps today available through 18:00 local and expires it at local midnight', () => {
        const slot = new Date('2026-11-30T00:00:00Z');
        expect(isPastSlot(slot, new Date('2026-11-30T23:59:59Z'))).toBe(false);
        expect(isPastSlot(slot, new Date('2026-12-01T00:00:00Z'))).toBe(false);
        expect(isPastSlot(slot, new Date('2026-12-01T05:59:59Z'))).toBe(false);
        expect(isPastSlot(slot, new Date('2026-12-01T06:00:00Z'))).toBe(true);
    });
    it('preserves SQL DATE and TIME instead of shifting their UTC wrappers', () => {
        expect(formatSlotDate(new Date('2026-12-01T00:00:00Z'))).toBe('01/12/2026');
        expect(formatSlotTime(new Date('1970-01-01T09:30:00Z'))).toBe('09:30');
        expect(formatSlotTime(new Date('1970-01-01T00:00:00Z'))).toBe('00:00');
        expect(formatSlotTime(new Date('1970-01-01T23:59:00Z'))).toBe('23:59');
    });
});

describe('slotWallClock for date-fns formatting', () => {
    it('keeps the stored calendar day and clock regardless of the runtime timezone', () => {
        // DATE 2026-12-05 and TIME 09:30 as Prisma returns them (UTC wrappers)
        expect(format(slotWallClock(new Date('2026-12-05T00:00:00Z')), 'yyyy-MM-dd')).toBe('2026-12-05');
        expect(format(slotWallClock(new Date('1970-01-01T09:30:00Z')), 'HH:mm')).toBe('09:30');
        expect(format(slotWallClock('1970-01-01T23:59:00.000Z'), 'HH:mm')).toBe('23:59');
    });
});
