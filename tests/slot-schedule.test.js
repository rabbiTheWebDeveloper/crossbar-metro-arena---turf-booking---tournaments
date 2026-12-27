import { afterEach, describe, expect, it, vi } from 'vitest';
import { DEFAULT_PRICING, SCHEDULE_SLOTS_DEFINITION, SLOT_SECTIONS } from '@/data/initialData';
import { buildSlots, openingWindow, periodSummary, periodTiers } from '@/components/home/slots';
import { kickoffDate, slotPrice } from '@/lib/booking';
import { formatTime12, timeToMinutes, toSlotStart } from '@/lib/dateUtils';
import { validateSlotPrices } from '@/lib/schemas';
import { Booking } from '@/models/booking-model';
import { Setting } from '@/models/setting-model';

const pricing = { slotPrices: SCHEDULE_SLOTS_DEFINITION, weekendDays: ['Friday', 'Saturday'] };
const FRIDAY = '2026-11-27';
const SUNDAY = '2026-11-29';

afterEach(() => vi.useRealTimers());

describe('13-slot schedule in five sections', () => {
    it('matches the rate sheet (section, weekend rate, weekday rate)', () => {
        const sheet = [
            ...Array(2).fill(['early_morning', 4500, 4000]),
            ...Array(4).fill(['morning_noon', 4000, 3500]),
            ...Array(2).fill(['midday', 5500, 4500]),
            ...Array(3).fill(['evening', 7000, 5500]),
            ...Array(2).fill(['night', 5000, 4500])
        ];
        expect(SLOT_SECTIONS.map(s => s.label)).toEqual(['Early Morning', 'Morning & Noon', 'Midday', 'Evening', 'Night']);
        expect(SCHEDULE_SLOTS_DEFINITION.map(s => [s.period, slotPrice(pricing, FRIDAY, s.slotNumber), slotPrice(pricing, SUNDAY, s.slotNumber)])).toEqual(sheet);
    });

    it('runs back to back from 6:00 AM to 1:30 AM with labels that match the times', () => {
        SCHEDULE_SLOTS_DEFINITION.forEach((s, i) => {
            expect(timeToMinutes(s.startTime)).toBe(360 + i * 90);
            expect(timeToMinutes(s.endTime) % 1440).toBe((360 + (i + 1) * 90) % 1440);
            expect(s.displayTime).toBe(`${formatTime12(s.startTime)} – ${formatTime12(s.endTime)}`);
        });
        expect(openingWindow(pricing)).toMatchObject({ open: 360, close: 1530, openLabel: '6 AM', closeLabel: '1:30 AM' });
    });

    it('keeps the 12:00 AM slot on the evening it follows', () => {
        expect(kickoffDate(FRIDAY, '24:00').toISOString()).toBe('2026-11-27T18:00:00.000Z'); // Saturday 00:00 in Dhaka
        expect(kickoffDate(FRIDAY, '18:00').toISOString()).toBe('2026-11-27T12:00:00.000Z');

        vi.useFakeTimers();
        vi.setSystemTime(new Date(`${FRIDAY}T23:00:00+06:00`));
        const tonight = buildSlots({ date: FRIDAY, today: FRIDAY, bookings: [], slotHolds: [], pricing: DEFAULT_PRICING });
        expect(tonight.filter(s => s.status === 'available').map(s => s.slotNumber)).toEqual([13]);
    });

    it('stores an after-midnight start edited by the admin past 24:00 and rejects unknown sections', () => {
        expect(toSlotStart('00:30')).toBe('24:30');
        expect(toSlotStart('06:00')).toBe('06:00');
        const edited = SCHEDULE_SLOTS_DEFINITION.map(s => (s.slotNumber === 13 ? { ...s, startTime: '00:00' } : s));
        expect(validateSlotPrices(edited).value[12].startTime).toBe('24:00');
        expect(validateSlotPrices(edited.map(s => ({ ...s, period: 'afternoon' }))).error).toMatch(/section/i);
    });

    it('is accepted by the settings and booking models', () => {
        expect(new Setting({ slotPrices: SCHEDULE_SLOTS_DEFINITION }).validateSync()).toBeFalsy();
        expect(new Booking({ slotNumber: 13 }).validateSync()?.errors.slotNumber).toBeUndefined();
        expect(new Booking({ slotNumber: 14 }).validateSync().errors.slotNumber).toBeDefined();
    });

    it('summarises every section for the home page', () => {
        expect(Object.values(periodSummary(pricing)).map(s => s.range)).toEqual(['6 AM – 9 AM', '9 AM – 3 PM', '3 PM – 6 PM', '6 PM – 10:30 PM', '10:30 PM – 1:30 AM']);
        expect(periodTiers(pricing)).toEqual({ early_morning: 'Standard', morning_noon: 'Off-peak', midday: 'Standard', evening: 'Peak', night: 'Standard' });
    });
});
