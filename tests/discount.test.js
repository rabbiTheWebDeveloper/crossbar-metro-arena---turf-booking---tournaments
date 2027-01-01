import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { buildSlots } from '@/components/home/slots';
import { SCHEDULE_SLOTS_DEFINITION } from '@/data/initialData';
import { slotPrice, slotQuote } from '@/lib/booking';
import { buildBookingInvoice, buildTokenInvoice } from '@/lib/invoice';
import { DEFAULT_DISCOUNT, discountSummary, slotRate } from '@/lib/pricing';
import { discountPriceError, validateDiscount } from '@/lib/schemas';
import { Setting } from '@/models/setting-model';

const SUNDAY = '2027-01-10';
const FRIDAY = '2027-01-15';
const withDiscount = (patch) => ({
    slotPrices: SCHEDULE_SLOTS_DEFINITION,
    weekendDays: ['Friday', 'Saturday'],
    discount: { ...DEFAULT_DISCOUNT, enabled: true, ...patch }
});
const pricesOn = (pricing, date) => SCHEDULE_SLOTS_DEFINITION.map(s => slotPrice(pricing, date, s.slotNumber));
const discountedSlots = (pricing, date = SUNDAY) => SCHEDULE_SLOTS_DEFINITION
    .filter(s => slotRate(pricing, date, s).discount > 0).map(s => s.slotNumber);

describe('common discount', () => {
    it('takes a percentage off every slot, on the weekday and the weekend price', () => {
        const pricing = withDiscount({ value: 20 });
        expect(discountedSlots(pricing)).toHaveLength(13);
        expect(slotPrice(pricing, SUNDAY, 9)).toBe(4400); // 5500
        expect(slotPrice(pricing, FRIDAY, 9)).toBe(5600); // 7000
    });

    it('takes a flat amount off and rounds percentages to whole taka', () => {
        expect(slotPrice(withDiscount({ type: 'flat', value: 500 }), SUNDAY, 9)).toBe(5000);
        expect(slotPrice(withDiscount({ value: 33.33 }), SUNDAY, 3)).toBe(3500 - 1167);
    });

    it('does nothing while switched off', () => {
        const off = withDiscount({ value: 20, enabled: false });
        expect(pricesOn(off, SUNDAY)).toEqual(pricesOn({ ...off, discount: undefined }, SUNDAY));
    });

    it('only counts on match dates inside the range, both ends included', () => {
        const pricing = withDiscount({ value: 10, startDate: '2027-01-10', endDate: '2027-01-12' });
        const on = ['2027-01-09', '2027-01-10', '2027-01-12', '2027-01-13'].map(d => discountedSlots(pricing, d).length > 0);
        expect(on).toEqual([false, true, true, false]);
    });

    it('only counts for kick-offs inside the time window, end excluded', () => {
        expect(discountedSlots(withDiscount({ value: 10, startTime: '15:00', endTime: '18:00' }))).toEqual([7, 8]);
        expect(discountedSlots(withDiscount({ value: 10, startTime: '21:00' }))).toEqual([11, 12, 13]);
        expect(discountedSlots(withDiscount({ value: 10, endTime: '09:00' }))).toEqual([1, 2]);
    });

    it('handles a window that runs past midnight', () => {
        expect(discountedSlots(withDiscount({ value: 10, startTime: '22:00', endTime: '02:00' }))).toEqual([12, 13]);
        expect(discountedSlots(withDiscount({ value: 10, startTime: '22:00', endTime: '00:00' }))).toEqual([12]);
    });
});

describe('slot-wise discount', () => {
    const pricing = withDiscount({
        mode: 'slot', value: 50, startTime: '06:00', endTime: '07:00',
        slots: [{ slotNumber: 3, type: 'percent', value: 10 }, { slotNumber: 9, type: 'flat', value: 1000 }]
    });
    it('uses each slot\'s own value and ignores the common value and time window', () => {
        expect(discountedSlots(pricing)).toEqual([3, 9]);
        expect(slotPrice(pricing, SUNDAY, 3)).toBe(3150);
        expect(slotPrice(pricing, SUNDAY, 9)).toBe(4500);
    });
});

describe('what customers and staff see', () => {
    it('shows the same price on the website as the server charges, with the old price struck through', () => {
        const pricing = withDiscount({ value: 20, label: 'Winter offer' });
        const slots = buildSlots({ date: SUNDAY, today: SUNDAY, bookings: [], slotHolds: [], pricing });
        expect(slots.map(s => s.price)).toEqual(pricesOn(pricing, SUNDAY));
        expect(slots[8]).toMatchObject({ price: 4400, listPrice: 5500, actualPrice: 5500, discount: 1100, isPeak: true });
        expect(slotQuote(pricing, SUNDAY, 9)).toEqual({ courtPrice: 4400, discountAmount: 1100, discountLabel: 'Winter offer' });
    });

    it('keeps the higher regular price struck through when an offer price is running too', () => {
        const def = { ...SCHEDULE_SLOTS_DEFINITION[8], weekdayActualPrice: 6500 };
        expect(slotRate(withDiscount({ value: 20 }), SUNDAY, def)).toMatchObject({ price: 4400, actualPrice: 6500 });
    });

    it('describes the discount, and stops once it has ended', () => {
        const pricing = withDiscount({ value: 20, startTime: '15:00', endTime: '18:00', endDate: '2027-01-12' });
        expect(discountSummary(pricing, '2027-01-12')).toMatchObject({ headline: '20% off', detail: expect.stringContaining('03:00 PM – 06:00 PM') });
        expect(discountSummary(pricing, '2027-01-13')).toBeNull();
        const mixed = withDiscount({ mode: 'slot', slots: [{ slotNumber: 1, type: 'percent', value: 10 }, { slotNumber: 2, type: 'percent', value: 30 }] });
        expect(discountSummary(mixed, SUNDAY).headline).toBe('Up to 30% off');
    });

    it('prints the discount on invoices without changing the total', () => {
        const booking = { bookingCode: 'CMA-1', courtPrice: 4400, discountAmount: 1100, totalPrice: 4600, addOns: [{ name: 'Bibs', price: 200 }], advanceAmount: 1000, dueAmount: 3600, paymentStatus: 'paid_advance' };
        for (const build of [buildBookingInvoice, buildTokenInvoice]) {
            const inv = build(booking, {});
            expect(inv).toMatchObject({ subtotal: 5700, discount: 1100, totalAmount: 4600 });
            expect(inv.items.reduce((s, i) => s + i.amount, 0)).toBe(inv.subtotal);
        }
    });
});

describe('validation and storage', () => {
    const on = { enabled: true, mode: 'common', type: 'percent', value: 10 };
    it('rejects discounts that make no sense', () => {
        expect(validateDiscount({ ...on, value: 100 }).error).toMatch(/below 100/);
        expect(validateDiscount({ ...on, value: -5 }).error).toBeTruthy();
        expect(validateDiscount({ ...on, value: '' }).error).toMatch(/how much/);
        expect(validateDiscount({ ...on, mode: 'slot', slots: [] }).error).toMatch(/at least one slot/);
        expect(validateDiscount({ ...on, slots: [{ slotNumber: 14, value: 5 }] }).error).toBeTruthy();
        expect(validateDiscount({ ...on, slots: [{ slotNumber: 1, value: 5 }, { slotNumber: 1, value: 6 }] }).error).toMatch(/more than one/);
        expect(validateDiscount({ ...on, startDate: '2027-01-12', endDate: '2027-01-10' }).error).toMatch(/before its start/);
        expect(validateDiscount({ ...on, startTime: '18:00', endTime: '15:00' }).error).toMatch(/after its start/);
        expect(validateDiscount({ ...on, startTime: '6pm' }).error).toMatch(/18:00/);
        expect(validateDiscount('10%').error).toBeTruthy();
    });

    it('refuses a flat discount that would make a slot free', () => {
        const { value } = validateDiscount({ ...on, type: 'flat', value: 3500 });
        expect(discountPriceError(value, SCHEDULE_SLOTS_DEFINITION)).toMatch(/slot 3/);
        expect(discountPriceError({ ...value, value: 3000 }, SCHEDULE_SLOTS_DEFINITION)).toBe('');
    });

    it('round-trips through the settings model and prices from the stored document', () => {
        expect(new Setting({}).toJSON().discount).toMatchObject({ enabled: false, mode: 'common' });
        const { value } = validateDiscount({ ...on, mode: 'slot', slots: [{ slotNumber: 9, type: 'flat', value: '500' }, { slotNumber: 1, value: '' }] });
        const settings = new Setting({ discount: value });
        expect(settings.validateSync()).toBeFalsy();
        expect(settings.toJSON().discount.slots).toEqual([{ slotNumber: 9, type: 'flat', value: 500 }]);
        expect(slotPrice(settings, SUNDAY, 9)).toBe(5000);
    });

    it('keeps the mobile app on the same calculation', () => {
        const code = (file) => readFileSync(file, 'utf8').replace(/\r\n/g, '\n').split(" */\nimport ")[1].replace(/from '.*dateUtils(\.js)?'/, '');
        expect(code('mobile/src/lib/pricing.js')).toBe(code('src/lib/pricing.js'));
    });
});
