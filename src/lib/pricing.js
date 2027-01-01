/**
 * The one place a slot price is worked out. The server (checkout, desk, bulk bookings) and every screen
 * call `slotRate`, so the price a customer sees is the price they are charged.
 * Safe to import from client components. mobile/src/lib/pricing.js is a copy: change both together.
 *
 * The discount depends only on the play date and the kick-off time, never on the moment of booking:
 *   {
 *     enabled, label,
 *     mode: 'common' -> one `type` + `value` for every slot kicking off inside startTime–endTime
 *           'slot'   -> its own type + value per slot, from `slots: [{ slotNumber, type, value }]`
 *     type: 'percent' | 'flat', value,
 *     startDate, endDate   play dates, inclusive ('' = no limit)
 *     startTime, endTime   daily kick-off window, end exclusive ('' = no limit); common mode only
 *   }
 */
import { formatIsoDate, formatTime12, isWeekendDate, timeToMinutes } from './dateUtils.js';

export const DISCOUNT_MODES = ['common', 'slot'];
export const DISCOUNT_TYPES = ['percent', 'flat'];

export const DEFAULT_DISCOUNT = {
    enabled: false,
    label: '',
    mode: 'common',
    type: 'percent',
    value: 0,
    slots: [],
    startDate: '',
    endDate: '',
    startTime: '',
    endTime: ''
};

/** Minutes on the arena's day: a time before 5 AM belongs to the evening before it (see toSlotStart). */
export const arenaMinutes = (hhmm) => {
    const mins = timeToMinutes(hhmm);
    return mins < 300 ? mins + 1440 : mins;
};

/** The { type, value } the discount gives this slot, ignoring dates; null when it gives none. */
export function discountRule(discount, def) {
    if (!discount?.enabled || !def) return null;
    let rule = discount;
    if (discount.mode === 'slot') {
        rule = (discount.slots || []).find(s => Number(s.slotNumber) === Number(def.slotNumber));
    } else {
        const kickoff = arenaMinutes(def.startTime);
        if (discount.startTime && kickoff < arenaMinutes(discount.startTime)) return null;
        if (discount.endTime && kickoff >= arenaMinutes(discount.endTime)) return null;
    }
    const value = Number(rule?.value) || 0;
    return value > 0 ? { type: rule.type === 'flat' ? 'flat' : 'percent', value } : null;
}

/** Whole taka taken off `price` by a rule, never more than the price itself. */
export function discountAmount(price, rule) {
    if (!rule) return 0;
    const off = rule.type === 'flat' ? rule.value : (price * rule.value) / 100;
    return Math.min(price, Math.max(0, Math.round(off)));
}

const coversDate = (discount, dateIso) => (
    (!discount.startDate || dateIso >= discount.startDate) && (!discount.endDate || dateIso <= discount.endDate)
);

/**
 * The price of one slot definition on one play date.
 *   price        what the customer pays
 *   listPrice    the rate card price before the discount
 *   discount     taka taken off by the discount (0 = none)
 *   actualPrice  the figure to show struck through (0 = nothing to strike)
 */
export function slotRate(pricing, dateIso, def) {
    const weekend = isWeekendDate(dateIso, pricing?.weekendDays);
    const listPrice = Number(weekend ? def?.weekendPrice : def?.weekdayPrice) || 0;
    const regular = Number(weekend ? def?.weekendActualPrice : def?.weekdayActualPrice) || 0;
    const campaign = pricing?.discount;
    const rule = campaign?.enabled && coversDate(campaign, dateIso) ? discountRule(campaign, def) : null;
    const discount = discountAmount(listPrice, rule);
    const price = listPrice - discount;
    const before = Math.max(regular, listPrice);
    return { price, listPrice, discount, actualPrice: before > price ? before : 0, weekend };
}

const ruleText = ({ type, value }) => (type === 'flat' ? `৳${Number(value).toLocaleString('en-US')} off` : `${value}% off`);

/**
 * What to tell customers about the discount, or null when none is running or coming up.
 * { label, headline: '20% off', detail: 'Kick-offs 03:00 PM – 06:00 PM · until Sun, 10 Jan 2027' }
 */
export function discountSummary(pricing, today) {
    const d = pricing?.discount;
    if (!d?.enabled || (d.endDate && d.endDate < today)) return null;
    const rules = (pricing.slotPrices || [])
        .map(def => ({ def, rule: discountRule(d, def) }))
        .filter(x => x.rule);
    if (!rules.length) return null;

    const texts = [...new Set(rules.map(x => ruleText(x.rule)))];
    let headline = texts[0];
    if (texts.length > 1) {
        const types = new Set(rules.map(x => x.rule.type));
        const top = rules.reduce((a, b) => (b.rule.value > a.rule.value ? b : a)).rule;
        headline = types.size === 1 ? `Up to ${ruleText(top)}` : 'Discounts on selected slots';
    }

    const parts = [];
    if (d.mode === 'slot') parts.push(rules.length === pricing.slotPrices.length ? 'All slots' : `On ${rules.map(x => x.def.displayTime).join(', ')}`);
    else if (d.startTime && d.endTime) parts.push(`Kick-offs ${formatTime12(d.startTime)} – ${formatTime12(d.endTime)}`);
    else if (d.startTime) parts.push(`Kick-offs from ${formatTime12(d.startTime)}`);
    else if (d.endTime) parts.push(`Kick-offs before ${formatTime12(d.endTime)}`);
    else parts.push('All slots');
    if (d.startDate && d.startDate > today) parts.push(`from ${formatIsoDate(d.startDate)}`);
    if (d.endDate) parts.push(`until ${formatIsoDate(d.endDate)}`);
    return { label: d.label || 'Discount', headline, detail: parts.join(' · ') };
}
