/** The offer as the public pages show it: price lists, the home page card and its countdown. */
import { describe, expect, it } from 'vitest';
import { SCHEDULE_SLOTS_DEFINITION } from '@/data/initialData';
import { countdownParts, offerDetails, priceListOn } from '@/lib/offer';
import { DEFAULT_DISCOUNT, slotRate } from '@/lib/pricing';

const withDiscount = (patch) => ({
    slotPrices: SCHEDULE_SLOTS_DEFINITION,
    weekendDays: ['Friday', 'Saturday'],
    discount: { ...DEFAULT_DISCOUNT, enabled: true, value: 50, ...patch }
});

describe('price list', () => {
    it('shows what checkout charges while the discount runs', () => {
        const pricing = withDiscount({ startDate: '2027-01-02', endDate: '2027-01-20' });
        priceListOn(pricing, '2027-01-20').forEach((s, i) => {
            const def = SCHEDULE_SLOTS_DEFINITION[i];
            expect([s.weekdayPrice, s.weekdayActualPrice]).toEqual([slotRate(pricing, '2027-01-20', def).price, def.weekdayPrice]);
            expect([s.weekendPrice, s.weekendActualPrice]).toEqual([slotRate(pricing, '2027-01-15', def).price, def.weekendPrice]);
        });
    });
    it('is the plain rate card before, after and without the discount', () => {
        const pricing = withDiscount({ startDate: '2027-01-02', endDate: '2027-01-20' });
        for (const day of ['2027-01-01', '2027-01-21']) expect(priceListOn(pricing, day)).toBe(SCHEDULE_SLOTS_DEFINITION);
        expect(priceListOn(withDiscount({ enabled: false }), '2027-01-05')).toBe(SCHEDULE_SLOTS_DEFINITION);
    });
    it('only touches the discounted slots', () => {
        const list = priceListOn(withDiscount({ mode: 'slot', slots: [{ slotNumber: 9, type: 'flat', value: 500 }] }), '2027-01-05');
        expect(list[8]).toMatchObject({ weekdayPrice: 5000, weekdayActualPrice: 5500 });
        expect(list[0]).toBe(SCHEDULE_SLOTS_DEFINITION[0]);
    });
});

describe('offer card', () => {
    it('carries the cheapest discounted price and ends at midnight in Dhaka', () => {
        const offer = offerDetails(withDiscount({ label: 'Launch offer', endDate: '2027-01-20' }), '2027-01-03');
        expect(offer).toMatchObject({ label: 'Launch offer', headline: '50% off', from: { price: 1750, was: 3500 }, firstDate: '2027-01-03', lastDate: '2027-01-20' });
        expect(new Date(offer.endsAt).toISOString()).toBe('2027-01-20T18:00:00.000Z');
    });
    it('quotes weekend prices when only weekend days are left', () => {
        expect(offerDetails(withDiscount({ startDate: '2027-01-15', endDate: '2027-01-16' }), '2027-01-03')).toMatchObject({ from: { price: 2000, was: 4000 }, firstDate: '2027-01-15' });
    });
    it('disappears once the discount has ended or is off', () => {
        expect(offerDetails(withDiscount({ endDate: '2027-01-20' }), '2027-01-21')).toBeNull();
        expect(offerDetails(withDiscount({ enabled: false }), '2027-01-03')).toBeNull();
    });
    it('counts down and never below zero', () => {
        expect(countdownParts(((2 * 24 + 3) * 3600 + 4 * 60 + 5) * 1000)).toEqual({ days: 2, hours: 3, minutes: 4, seconds: 5 });
        expect(countdownParts(-5000)).toEqual({ days: 0, hours: 0, minutes: 0, seconds: 0 });
    });
});
