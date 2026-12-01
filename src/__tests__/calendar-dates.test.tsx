// CI runs in UTC, where DATE columns (UTC midnight wrappers) never shift. The
// bug this file guards against only shows in a browser west of UTC, so force
// El Salvador's zone before any Date is created.
process.env.TZ = 'America/El_Salvador';

import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent, within } from '@testing-library/react';
import { AvailabilityCalendar } from '@/components/instructor/AvailabilityCalendar';
import { BookingModal } from '@/components/booking/BookingModal';
import { LanguageProvider } from '@/components/providers/LanguageProvider';
import { hasSlotStarted } from '@/lib/dates';

vi.mock('sonner', () => ({ toast: { error: vi.fn(), success: vi.fn() } }));

// 2026-11-30 22:25 in El Salvador.
const NOW = new Date('2026-12-01T04:25:00Z');

function slot(id: string, date: string, start: string, end: string) {
    return {
        id,
        date: new Date(`${date}T00:00:00.000Z`),
        startTime: new Date(`1970-01-01T${start}:00.000Z`),
        endTime: new Date(`1970-01-01T${end}:00.000Z`),
        isAvailable: true,
        maxStudents: 1,
        currentBookings: 0,
    };
}

beforeEach(() => {
    vi.useFakeTimers({ now: NOW, toFake: ['Date'] });
});

afterEach(() => {
    vi.useRealTimers();
});

describe('hasSlotStarted', () => {
    const today = new Date('2026-11-30T00:00:00Z');
    it.each([
        ['earlier today', today, '08:00', true],
        ['right now', today, '22:25', true],
        ['later today', today, '23:00', false],
        ['tomorrow, early', new Date('2026-12-01T00:00:00Z'), '06:00', false],
        ['yesterday, late', new Date('2026-11-29T00:00:00Z'), '23:59', true],
    ])('%s', (_label, date, start, expected) => {
        expect(hasSlotStarted(date, new Date(`1970-01-01T${start}:00Z`), NOW)).toBe(expected);
    });

    it('accepts the ISO strings a client component can receive', () => {
        expect(hasSlotStarted('2026-12-01T00:00:00.000Z', '1970-01-01T08:00:00.000Z', NOW)).toBe(false);
    });
});

describe('public booking calendar in an El Salvador browser', () => {
    const slots = [
        slot('past-today', '2026-11-30', '08:00', '10:00'),
        slot('tomorrow', '2026-12-01', '08:00', '10:00'),
        slot('thursday', '2026-12-03', '14:00', '16:00'),
        slot('friday', '2026-12-04', '08:00', '10:00'),
    ];

    function renderCalendar(onSelectSlot = vi.fn()) {
        render(
            <LanguageProvider>
                <AvailabilityCalendar slots={slots} onSelectSlot={onSelectSlot} />
            </LanguageProvider>
        );
        return onSelectSlot;
    }

    it('opens on the first bookable day, not the day before it', () => {
        renderCalendar();
        // The slot list header shows the selected day.
        expect(screen.getByText('December 1')).toBeInTheDocument();
        expect(screen.getByRole('button', { name: /08:00/ })).toBeInTheDocument();
    });

    it('lists each slot under its own date and selects that slot', () => {
        const onSelectSlot = renderCalendar();

        fireEvent.click(screen.getByRole('button', { name: /December 4th/ }));
        expect(screen.getByText('December 4')).toBeInTheDocument();
        fireEvent.click(screen.getByRole('button', { name: /08:00/ }));
        expect(onSelectSlot).toHaveBeenCalledWith(expect.objectContaining({ id: 'friday' }));

        fireEvent.click(screen.getByRole('button', { name: /December 3rd/ }));
        expect(screen.getByText('December 3')).toBeInTheDocument();
        const times = screen.getAllByRole('button', { name: /Book at/ });
        expect(times.map((b) => b.textContent)).toEqual([expect.stringContaining('14:00')]);
    });

    it('hides slots that already started today', () => {
        renderCalendar();
        fireEvent.click(screen.getByRole('button', { name: /November 30th/ }));
        expect(screen.queryByRole('button', { name: /Book at/ })).not.toBeInTheDocument();
    });
});

describe('BookingModal date', () => {
    it('shows the slot date as stored', () => {
        render(
            <LanguageProvider>
                <BookingModal
                    isOpen
                    onClose={vi.fn()}
                    slot={slot('friday', '2026-12-04', '08:00', '10:00')}
                    instructor={{ id: 'i1', name: 'Lucía Castro', hourlyRate: 18 }}
                />
            </LanguageProvider>
        );
        const dialog = screen.getByRole('dialog');
        expect(within(dialog).getByText('Friday, December 4')).toBeInTheDocument();
        expect(within(dialog).getByText('08:00 - 10:00')).toBeInTheDocument();
    });
});
