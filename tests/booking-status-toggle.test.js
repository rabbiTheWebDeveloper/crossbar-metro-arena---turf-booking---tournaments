import { describe, it, expect } from 'vitest';
import { isDateClosedForBooking } from '@/lib/dateUtils';
import { buildSlots } from '@/components/home/slots';
import { validate } from '@/lib/validate';
import { SETTINGS_SCHEMA } from '@/lib/schemas';
import { DEFAULT_PRICING } from '@/data/initialData';

describe('online booking status toggle (ON / OFF + cutoff date)', () => {
    it('defaults to ON so all dates are open for booking', () => {
        expect(DEFAULT_PRICING.bookingEnabled).toBe(true);
        expect(isDateClosedForBooking('2026-12-08', DEFAULT_PRICING)).toBe(false);
        expect(isDateClosedForBooking('2026-12-20', DEFAULT_PRICING)).toBe(false);
        expect(isDateClosedForBooking('2026-12-21', DEFAULT_PRICING)).toBe(false);
    });

    it('keeps all dates open when bookingEnabled is true even if a previous cutoff date exists', () => {
        const cfg = { bookingEnabled: true, bookingClosedUntil: '2026-12-20' };
        expect(isDateClosedForBooking('2026-12-08', cfg)).toBe(false);
        expect(isDateClosedForBooking('2026-12-20', cfg)).toBe(false);
        expect(isDateClosedForBooking('2026-12-21', cfg)).toBe(false);
    });

    it('closes all dates when bookingEnabled is false and no cutoff date is set', () => {
        const cfg = { bookingEnabled: false, bookingClosedUntil: '' };
        expect(isDateClosedForBooking('2026-12-08', cfg)).toBe(true);
        expect(isDateClosedForBooking('2026-12-20', cfg)).toBe(true);
        expect(isDateClosedForBooking('2026-12-21', cfg)).toBe(true);
    });

    it('closes dates through the 20th inclusive and leaves dates after the 20th open', () => {
        const cfg = { bookingEnabled: false, bookingClosedUntil: '2026-12-20' };
        expect(isDateClosedForBooking('2026-12-08', cfg)).toBe(true);
        expect(isDateClosedForBooking('2026-12-19', cfg)).toBe(true);
        expect(isDateClosedForBooking('2026-12-20', cfg)).toBe(true);
        expect(isDateClosedForBooking('2026-12-21', cfg)).toBe(false);
        expect(isDateClosedForBooking('2026-12-31', cfg)).toBe(false);
    });

    it('marks slots through the 20th as booked and slots after the 20th as open (unless actually booked)', () => {
        const pricing = {
            ...DEFAULT_PRICING,
            bookingEnabled: false,
            bookingClosedUntil: '2026-12-20'
        };

        // On the 15th and 20th: all 12 slots show as booked
        const on15th = buildSlots({ date: '2026-12-15', today: '2026-12-08', bookings: [], slotHolds: [], pricing });
        expect(on15th).toHaveLength(12);
        expect(on15th.every(s => s.status === 'booked' && s.closedByAdmin === true)).toBe(true);

        const on20th = buildSlots({ date: '2026-12-20', today: '2026-12-08', bookings: [], slotHolds: [], pricing });
        expect(on20th.every(s => s.status === 'booked' && s.closedByAdmin === true)).toBe(true);

        // On the 21st with one real booking on Slot 9: Slot 9 is booked, other 11 are available
        const realBookings = [
            { id: 'b1', date: '2026-12-21', slotNumber: 9, paymentStatus: 'paid_advance', teamName: 'Uttara FC' }
        ];
        const on21st = buildSlots({ date: '2026-12-21', today: '2026-12-08', bookings: realBookings, slotHolds: [], pricing });
        const slot9 = on21st.find(s => s.slotNumber === 9);
        expect(slot9.status).toBe('booked');
        expect(slot9.closedByAdmin).toBe(false);
        expect(on21st.filter(s => s.status === 'available')).toHaveLength(11);

        // Toggling back ON immediately reopens the 15th and 20th
        const reopenedPricing = { ...pricing, bookingEnabled: true };
        const reopened20th = buildSlots({ date: '2026-12-20', today: '2026-12-08', bookings: [], slotHolds: [], pricing: reopenedPricing });
        expect(reopened20th.every(s => s.status === 'available')).toBe(true);
    });

    it('validates bookingEnabled and bookingClosedUntil in SETTINGS_SCHEMA (including clearing date)', () => {
        const r1 = validate({ bookingEnabled: false, bookingClosedUntil: '2026-12-20' }, SETTINGS_SCHEMA, { partial: true });
        expect(r1.error).toBeUndefined();
        expect(r1.data).toEqual({ bookingEnabled: false, bookingClosedUntil: '2026-12-20' });

        const r2 = validate({ bookingEnabled: false, bookingClosedUntil: '' }, SETTINGS_SCHEMA, { partial: true });
        expect(r2.error).toBeUndefined();
        expect(r2.data).toEqual({ bookingEnabled: false, bookingClosedUntil: '' });

        const r3 = validate({ bookingEnabled: false, bookingClosedUntil: '2026-02-30' }, SETTINGS_SCHEMA, { partial: true });
        expect(r3.error).toMatch(/real calendar date/i);
    });
});
