import { afterEach, describe, expect, it, vi } from 'vitest';
import { DEFAULT_PRICING, SLOT_SCHEDULE_VERSION } from '@/data/initialData';
import { loadPricing } from '@/lib/booking';
import { SETTINGS_SCHEMA } from '@/lib/schemas';
import { validate } from '@/lib/validate';
import { BookingAddOn } from '@/models/booking-addon-model';
import { Setting } from '@/models/setting-model';

afterEach(() => vi.restoreAllMocks());

/** Serve `fields` as the stored settings document; returns it with its save() spied on. */
const store = (fields) => {
    const doc = new Setting({ slotScheduleVersion: SLOT_SCHEDULE_VERSION, ...fields });
    vi.spyOn(doc, 'save').mockResolvedValue(doc);
    vi.spyOn(Setting, 'findOne').mockResolvedValue(doc);
    return doc;
};

describe('online advance', () => {
    it('is BDT 1,000 by default', () => {
        expect(DEFAULT_PRICING.advanceAmount).toBe(1000);
        expect(new Setting({}).advanceAmount).toBe(1000);
    });

    it('raises the old stored BDT 500 default once', async () => {
        const doc = store({ advanceAmount: 500 });
        expect((await Setting.getOrCreateSettings()).advanceAmount).toBe(1000);
        await Setting.getOrCreateSettings();
        expect(doc.save).toHaveBeenCalledTimes(1);
    });

    it('keeps an amount the admin chose, even 500 set later', async () => {
        store({ advanceAmount: 1500 });
        expect((await Setting.getOrCreateSettings()).advanceAmount).toBe(1500);
        store({ advanceAmount: 500, advanceDefaultApplied: true });
        expect((await Setting.getOrCreateSettings()).advanceAmount).toBe(500);
    });

    it('never charges a zero advance at checkout, and refuses to save one', async () => {
        store({ advanceAmount: 0, advanceDefaultApplied: true });
        vi.spyOn(BookingAddOn, 'ensureSeeded').mockResolvedValue();
        vi.spyOn(BookingAddOn, 'find').mockReturnValue({ sort: async () => [] });
        expect((await loadPricing()).advanceAmount).toBe(1000);
        expect(validate({ advanceAmount: 0 }, SETTINGS_SCHEMA, { partial: true }).error).toMatch(/Advance amount/);
        expect(validate({ advanceAmount: 1000 }, SETTINGS_SCHEMA, { partial: true }).data).toEqual({ advanceAmount: 1000 });
    });
});
