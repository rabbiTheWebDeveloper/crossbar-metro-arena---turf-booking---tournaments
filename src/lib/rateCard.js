/**
 * The rate card and booking rules as plain facts, worked out from the settings the admin saved.
 *
 * Every page that states a price, a time, the advance or a rule reads it from here, so the home page, the FAQs,
 * the policy pages and Google's structured data can never disagree with what the checkout charges.
 * Pure functions only (no React, no database): safe in server pages, client components and tests.
 */
import { DEFAULT_PRICING, SCHEDULE_SLOTS_DEFINITION, SLOT_COUNT, SLOT_SECTIONS } from '../data/initialData';
import { DAY_NAMES, timeToMinutes } from './dateUtils';

export const SLOT_MINUTES = 90;

/** "BDT 2,800" */
export const bdt = (amount) => `BDT ${Math.round(Number(amount) || 0).toLocaleString('en-US')}`;

/** 5500 -> "৫,৫০০", "1:30" -> "১:৩০" */
export const bnDigits = (value) => (typeof value === 'number' ? Math.round(value).toLocaleString('en-US') : String(value ?? ''))
    .replace(/\d/g, d => '০১২৩৪৫৬৭৮৯'[d]);

/** 5500 -> "৫,৫০০ টাকা" */
export const takaBn = (amount) => `${bnDigits(Number(amount) || 0)} টাকা`;

/* ------------------------------------------------------------------------------------------------
 * Times
 * ---------------------------------------------------------------------------------------------- */

/** "18:00" -> "6:00 PM", "24:00" -> "12:00 AM" */
export function clock12(hhmm) {
    const mins = timeToMinutes(hhmm);
    const h24 = Math.floor(mins / 60) % 24;
    const m = mins % 60;
    const h12 = h24 % 12 === 0 ? 12 : h24 % 12;
    return `${h12}:${String(m).padStart(2, '0')} ${h24 < 12 ? 'AM' : 'PM'}`;
}

/** "18:00" -> "6 PM", "07:30" -> "7:30 AM" (compact, for ranges) */
export const clockShort = (hhmm) => clock12(hhmm).replace(':00 ', ' ');

/** ("18:00", "19:30") -> "6 – 7:30 PM"; AM / PM is written twice only when it changes: "10:30 AM – 12 PM". */
export function rangeShort(start, end) {
    const from = clockShort(start);
    const to = clockShort(end);
    return `${from.slice(-2) === to.slice(-2) ? from.slice(0, -3) : from} – ${to}`;
}

/** The word Bangla puts in front of a clock time instead of AM / PM. */
function dayPartBn(hhmm) {
    const h = Math.floor(timeToMinutes(hhmm) / 60) % 24;
    if (h >= 5 && h < 12) return 'সকাল';
    if (h >= 12 && h < 15) return 'দুপুর';
    if (h >= 15 && h < 18) return 'বিকাল';
    if (h >= 18 && h < 20) return 'সন্ধ্যা';
    return 'রাত';
}

/** "18:00" -> "সন্ধ্যা ৬:০০" */
export const clockBn = (hhmm) => `${dayPartBn(hhmm)} ${bnDigits(clock12(hhmm).split(' ')[0])}`;

/** ("18:00", "19:30") -> "সন্ধ্যা ৬:০০ – ৭:৩০"; the second word is kept only when the part of the day changes. */
export function rangeBn(start, end) {
    const last = clockBn(end);
    return `${clockBn(start)} – ${dayPartBn(start) === dayPartBn(end) ? last.split(' ')[1] : last}`;
}

/* ------------------------------------------------------------------------------------------------
 * Rate card
 * ---------------------------------------------------------------------------------------------- */

/** The admin's slot definitions (falls back to the built-in schedule). */
export function slotDefinitions(pricing) {
    return Array.isArray(pricing?.slotPrices) && pricing.slotPrices.length === SLOT_COUNT ? pricing.slotPrices : SCHEDULE_SLOTS_DEFINITION;
}

/** The regular ("actual") price of a slot when an offer is running on it, otherwise 0. */
export function actualPriceOf(def, weekend) {
    const actual = Number(weekend ? def.weekendActualPrice : def.weekdayActualPrice) || 0;
    const offer = Number(weekend ? def.weekendPrice : def.weekdayPrice) || 0;
    return actual > offer ? actual : 0;
}

/** Biggest saving on the price list (0 when no offer is running): "up to BDT 2,000 off". */
export function maxDiscount(pricing) {
    return slotDefinitions(pricing).reduce((max, d) => Math.max(
        max,
        (Number(d.weekdayActualPrice) || 0) - (Number(d.weekdayPrice) || 0),
        (Number(d.weekendActualPrice) || 0) - (Number(d.weekendPrice) || 0)
    ), 0);
}

/** { early_morning: { range: '6 AM – 9 AM', slots, weekdayMin, weekdayMax, weekendMin, weekendMax, count }, … } */
export function periodSummary(pricing) {
    const out = {};
    for (const { key } of SLOT_SECTIONS) {
        const defs = slotDefinitions(pricing).filter(d => d.period === key);
        if (!defs.length) continue;
        const weekday = defs.map(d => Number(d.weekdayPrice) || 0);
        const weekend = defs.map(d => Number(d.weekendPrice) || 0);
        out[key] = {
            count: defs.length,
            range: `${clockShort(defs[0].startTime)} – ${clockShort(defs[defs.length - 1].endTime)}`,
            slots: defs,
            weekdayMin: Math.min(...weekday), weekdayMax: Math.max(...weekday),
            weekendMin: Math.min(...weekend), weekendMax: Math.max(...weekend)
        };
    }
    return out;
}

/** Label each section from its real weekday rates: the cheapest is Off-peak, the dearest is Peak, the rest Standard. */
export function periodTiers(pricing) {
    const summary = periodSummary(pricing);
    const rates = Object.values(summary).map(s => s.weekdayMax);
    const low = Math.min(...rates);
    const high = Math.max(...rates);
    const tierOf = (rate) => (low === high ? 'Standard' : rate === high ? 'Peak' : rate === low ? 'Off-peak' : 'Standard');
    return Object.fromEntries(Object.keys(summary).map(key => [key, tierOf(summary[key].weekdayMax)]));
}

/** Arena opening / closing minutes derived from the first and last slot. */
export function openingWindow(pricing) {
    const defs = slotDefinitions(pricing);
    const open = timeToMinutes(defs[0].startTime);
    const end = timeToMinutes(defs[defs.length - 1].endTime);
    // the last slot may finish after midnight ("01:30"): count that as the same arena day
    const close = end <= open ? end + 1440 : end;
    return { open, close, openLabel: clockShort(defs[0].startTime), closeLabel: clockShort(defs[defs.length - 1].endTime) };
}

/* ------------------------------------------------------------------------------------------------
 * Rules
 * ---------------------------------------------------------------------------------------------- */

/** A saved rule when it is a usable number, otherwise the built-in default. */
function rule(pricing, key, { allowZero = false } = {}) {
    const raw = pricing?.[key];
    const n = Number(raw);
    const usable = raw !== null && raw !== undefined && raw !== '' && Number.isFinite(n) && (allowZero ? n >= 0 : n > 0);
    return usable ? n : DEFAULT_PRICING[key];
}

/** The advance (BDT) that locks a slot. */
export const advanceOf = (pricing) => rule(pricing, 'advanceAmount');

const DAY_NAMES_BN = { Sunday: 'রবি', Monday: 'সোম', Tuesday: 'মঙ্গল', Wednesday: 'বুধ', Thursday: 'বৃহস্পতি', Friday: 'শুক্র', Saturday: 'শনি' };

/** Join day names the way people say them: a run of three or more days becomes "Sunday to Thursday". */
function sayDays(days, bangla) {
    const name = (d) => (bangla ? DAY_NAMES_BN[d] : d);
    if (days.length > 2) {
        // Read the week as a circle, so Saturday to Monday is one run too
        const start = days.find(d => !days.includes(DAY_NAMES[(DAY_NAMES.indexOf(d) + 6) % 7]));
        const from = start ? DAY_NAMES.indexOf(start) : 0;
        const run = days.map((_, i) => DAY_NAMES[(from + i) % 7]);
        if (run.every(d => days.includes(d))) return `${name(run[0])} ${bangla ? 'থেকে' : 'to'} ${name(run[run.length - 1])}`;
    }
    const names = days.map(name);
    if (names.length < 2) return names[0] || '';
    return `${names.slice(0, -1).join(', ')} ${bangla ? 'ও' : 'and'} ${names[names.length - 1]}`;
}

/** The part of the day with the lowest weekday rate, or null when the cheapest slots are scattered or all cost the same. */
function cheapestWindow(defs) {
    const rates = defs.map(d => Number(d.weekdayPrice) || 0);
    const low = Math.min(...rates);
    const first = rates.indexOf(low);
    const last = rates.lastIndexOf(low);
    if (low === Math.max(...rates) || rates.slice(first, last + 1).some(r => r !== low)) return null;
    return { start: defs[first].startTime, end: defs[last].endTime };
}

/** Everything the copy needs to know about prices, hours and rules, in one object. */
export function rateFacts(pricing) {
    const defs = slotDefinitions(pricing);
    const list = (key) => defs.map(d => Number(d[key]) || 0);
    const weekendDays = DAY_NAMES.filter(d => (pricing?.weekendDays?.length ? pricing.weekendDays : DEFAULT_PRICING.weekendDays).includes(d));
    const weekdays = DAY_NAMES.filter(d => !weekendDays.includes(d));
    const first = defs[0];
    const last = defs[defs.length - 1];
    return {
        slots: defs,
        slotCount: defs.length,
        weekday: { min: Math.min(...list('weekdayPrice')), max: Math.max(...list('weekdayPrice')), days: sayDays(weekdays), daysBn: sayDays(weekdays, true) },
        weekend: { min: Math.min(...list('weekendPrice')), max: Math.max(...list('weekendPrice')), days: sayDays(weekendDays), daysBn: sayDays(weekendDays, true) },
        cheapest: cheapestWindow(defs),
        opens: first.startTime,
        closes: last.endTime,
        lastSlot: { start: last.startTime, end: last.endTime },
        advance: advanceOf(pricing),
        holdMinutes: rule(pricing, 'holdMinutes'),
        windowDays: rule(pricing, 'bookingWindowDays'),
        cancellationHours: rule(pricing, 'cancellationHours', { allowZero: true })
    };
}
