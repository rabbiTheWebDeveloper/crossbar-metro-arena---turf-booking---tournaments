/**
 * The admin's discount as the public pages present it. Prices still come from lib/pricing.js (slotRate),
 * so what is advertised is what checkout charges. Safe to import from client components.
 */
import { addDaysIso, formatIsoDate, kickoffDate } from './dateUtils.js';
import { discountAmount, discountRule, discountSummary, slotRate } from './pricing.js';

/**
 * The slot definitions for a price list that is not tied to one date. While the discount covers `today` the
 * prices have it taken off and the regular price moves to the "actual" (struck-through) fields.
 */
export function priceListOn(pricing, today) {
    const defs = pricing?.slotPrices || [];
    const d = pricing?.discount;
    if (!d?.enabled || (d.startDate && today < d.startDate) || (d.endDate && today > d.endDate)) return defs;
    return defs.map((def) => {
        const rule = discountRule(d, def);
        if (!rule) return def;
        const cut = (price, actual) => {
            const list = Number(price) || 0;
            return [list - discountAmount(list, rule), Math.max(Number(actual) || 0, list)];
        };
        const [weekdayPrice, weekdayActualPrice] = cut(def.weekdayPrice, def.weekdayActualPrice);
        const [weekendPrice, weekendActualPrice] = cut(def.weekendPrice, def.weekendActualPrice);
        return { ...def, weekdayPrice, weekdayActualPrice, weekendPrice, weekendActualPrice };
    });
}

/**
 * What the home page's offer card shows, or null when no discount is running or coming up.
 *   label, headline, detail   see discountSummary
 *   from     { price, was } of the cheapest discounted slot in the offer's next seven days
 *   firstDate / lastDate      play dates the card may send people to (lastDate '' = open-ended)
 *   lastDay  'Wed, 20 Jan' or ''
 *   endsAt   ms timestamp when the last discounted play date ends in Dhaka, or null
 */
export function offerDetails(pricing, today) {
    const summary = discountSummary(pricing, today);
    if (!summary) return null;
    const { startDate, endDate } = pricing.discount;
    const firstDate = startDate && startDate > today ? startDate : today;
    let from = null;
    for (let i = 0, date = firstDate; i < 7 && (!endDate || date <= endDate); i++, date = addDaysIso(date, 1)) {
        for (const def of pricing.slotPrices) {
            const rate = slotRate(pricing, date, def);
            if (rate.discount > 0 && (!from || rate.price < from.price)) from = { price: rate.price, was: rate.actualPrice };
        }
    }
    return {
        ...summary,
        from,
        firstDate,
        lastDate: endDate || '',
        lastDay: endDate ? formatIsoDate(endDate, { weekday: 'short', day: 'numeric', month: 'short' }) : '',
        endsAt: endDate ? kickoffDate(endDate, '24:00').getTime() : null
    };
}

/** Milliseconds -> { days, hours, minutes, seconds }, never negative. */
export function countdownParts(ms) {
    const total = Math.max(0, Math.floor(ms / 1000));
    return { days: Math.floor(total / 86400), hours: Math.floor(total / 3600) % 24, minutes: Math.floor(total / 60) % 60, seconds: total % 60 };
}
