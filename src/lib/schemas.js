/**
 * Input schemas for the admin / write API routes (see lib/validate.js for the rule syntax).
 * Keeping them here keeps route files small and lets POST and PATCH share one definition.
 */
import { SLOT_COUNT, SLOT_SECTIONS } from '../data/initialData.js';
import { SLOT_START_REGEX, toSlotStart } from './dateUtils.js';
import { DISCOUNT_MODES, DISCOUNT_TYPES, arenaMinutes, discountAmount, discountRule } from './pricing.js';
import { validate } from './validate.js';

export const EXPENSE_CATEGORY_KEYS = ['turf_maintenance', 'floodlight_electricity', 'staff_wages', 'rent', 'equipment', 'marketing', 'other'];
export const INCOME_SOURCE_KEYS = ['shop_sales', 'event_fees', 'sponsorship', 'other'];
export const REFUND_METHODS = ['bkash', 'nagad', 'rocket', 'bank', 'bank_transfer', 'card', 'cash'];
export const REFUND_STATUSES = ['pending', 'approved', 'completed', 'rejected'];
export const PRODUCT_CATEGORIES = ['accessories', 'balls', 'apparel', 'footwear', 'drinks', 'equipment'];
export const GALLERY_ASPECTS = ['wide', 'square', 'portrait', 'tall'];
export const TOURNAMENT_STATUSES = ['open', 'fast_filling', 'closed', 'completed'];

export const TOURNAMENT_SCHEMA = {
    title: { type: 'string', required: true, min: 3, max: 120, label: 'Tournament title' },
    edition: { type: 'string', max: 80, default: 'Season Trophy' },
    category: { type: 'string', max: 80, default: '7v7 Championship' },
    format: { type: 'string', max: 120, default: '7 vs 7 Knockouts' },
    dates: { type: 'string', required: true, max: 80, label: 'Tournament dates' },
    registrationDeadline: { type: 'date', label: 'Registration deadline' },
    entryFee: { type: 'money', required: true, label: 'Entry fee' },
    prizePool: { type: 'money', default: 0, label: 'Prize pool' },
    firstPrize: { type: 'string', max: 80, default: '' },
    runnerUpPrize: { type: 'string', max: 80, default: '' },
    maxTeams: { type: 'int', min: 2, max: 128, default: 16, label: 'Max teams' },
    registeredCount: { type: 'int', min: 0, max: 128, label: 'Registered count' },
    status: { type: 'enum', values: TOURNAMENT_STATUSES },
    highlights: { type: 'stringArray', maxItems: 12, itemMax: 120, default: [] },
    rules: { type: 'stringArray', maxItems: 20, itemMax: 240, default: [] },
    bannerUrl: { type: 'url', label: 'Banner image', default: '' }
};

export const EXPENSE_SCHEMA = {
    title: { type: 'string', required: true, min: 2, max: 120, label: 'Title' },
    category: { type: 'enum', values: EXPENSE_CATEGORY_KEYS, default: 'other' },
    amount: { type: 'money', required: true, label: 'Amount' },
    date: { type: 'date', required: true, label: 'Date' },
    receiptNote: { type: 'text', max: 300, default: '', label: 'Receipt note' }
};

export const OTHER_INCOME_SCHEMA = {
    source: { type: 'enum', values: INCOME_SOURCE_KEYS, default: 'other' },
    title: { type: 'string', required: true, min: 2, max: 120, label: 'Title' },
    amount: { type: 'money', required: true, label: 'Amount' },
    date: { type: 'date', required: true, label: 'Date' },
    notes: { type: 'text', max: 300, default: '' }
};

export const REFUND_SCHEMA = {
    bookingId: { type: 'string', max: 40, default: '', label: 'Booking id' },
    bookingCode: { type: 'string', required: true, max: 30, label: 'Booking code' },
    customerName: { type: 'string', required: true, min: 2, max: 80, label: 'Customer name' },
    customerPhone: { type: 'phone', label: 'Customer phone' },
    amount: { type: 'money', required: true, label: 'Refund amount' },
    reason: { type: 'string', max: 60, default: 'player_cancelled' },
    refundMethod: { type: 'enum', values: REFUND_METHODS, default: 'bkash', label: 'Refund method' }
};

export const REFUND_UPDATE_SCHEMA = {
    status: { type: 'enum', values: REFUND_STATUSES },
    amount: { type: 'money', label: 'Refund amount' },
    refundMethod: { type: 'enum', values: REFUND_METHODS, label: 'Refund method' },
    transactionRef: { type: 'string', max: 300, label: 'Transaction reference' },
    notes: { type: 'text', max: 300 },
    refundedDate: { type: 'date', label: 'Refunded date' }
};

export const PRODUCT_SCHEMA = {
    name: { type: 'string', required: true, min: 2, max: 120, label: 'Product name' },
    category: { type: 'enum', values: PRODUCT_CATEGORIES, default: 'accessories' },
    price: { type: 'money', required: true, label: 'Price' },
    salePrice: { type: 'money', label: 'Sale price' },
    stock: { type: 'int', min: 0, max: 100000, default: 10, label: 'Stock' },
    sizes: { type: 'stringArray', maxItems: 15, itemMax: 20, default: [] },
    badge: { type: 'string', max: 30, default: '' },
    description: { type: 'text', max: 600, default: '' },
    image: { type: 'url', label: 'Image' },
    featured: { type: 'bool' },
    visible: { type: 'bool' }
};

export const GALLERY_SCHEMA = {
    title: { type: 'string', required: true, min: 2, max: 120, label: 'Title' },
    url: { type: 'url', required: true, label: 'Image URL' },
    album: { type: 'string', max: 60, default: 'Arena' },
    caption: { type: 'text', max: 300, default: '' },
    photographer: { type: 'string', max: 80, default: 'Media Desk' },
    featured: { type: 'bool', default: false },
    aspect: { type: 'enum', values: GALLERY_ASPECTS, default: 'wide' },
    tags: { type: 'stringArray', maxItems: 15, itemMax: 40, default: [] }
};


export const PAYMENT_METHODS = ['pay_at_turf', 'bkash', 'nagad', 'rocket', 'upay', 'card', 'cash'];
export const MATCH_TYPES = ['friendly', 'competitive', 'practice', 'corporate'];

/** Admin edits to an existing booking (money fields are clamped against the booking total in the route). */
export const BOOKING_UPDATE_SCHEMA = {
    date: { type: 'date', label: 'Match date' },
    slotNumber: { type: 'int', min: 1, max: SLOT_COUNT, label: 'Time slot' },
    courtPrice: { type: 'money', label: 'Slot price' },
    keepPrice: { type: 'bool' },
    collectedCash: { type: 'money', label: 'Collected cash' },
    advanceAmount: { type: 'money', label: 'Paid amount' },
    paymentStatus: { type: 'enum', values: ['paid_full', 'needs_refund', 'confirmed_unpaid', 'paid_advance'], label: 'Payment status' },
    status: { type: 'enum', values: ['paid_full', 'needs_refund', 'confirmed_unpaid', 'paid_advance'], label: 'Status' },
    paymentMethod: { type: 'enum', values: PAYMENT_METHODS, label: 'Payment method' },
    played: { type: 'bool' },
    notes: { type: 'text', max: 500 },
    transactionId: { type: 'string', max: 80, label: 'Transaction id' },
    captainName: { type: 'string', min: 2, max: 80, label: 'Captain name' },
    captainPhone: { type: 'phone', label: 'Captain phone' },
    teamName: { type: 'string', min: 2, max: 80, label: 'Team name' }
};

/** Weekly fixed-slot (bulk) booking request. */
export const BULK_BOOKING_SCHEMA = {
    captainName: { type: 'string', required: true, min: 2, max: 80, label: 'Captain name' },
    captainPhone: { type: 'phone', required: true, label: 'Captain mobile number' },
    teamName: { type: 'string', required: true, min: 2, max: 80, label: 'Team name' },
    startDate: { type: 'date', label: 'Start date' },
    endDate: { type: 'date', label: 'End date' },
    paidPerSlot: { type: 'money', default: 0, label: 'Paid per slot' },
    paymentMethod: { type: 'enum', values: [...PAYMENT_METHODS, 'bank'], default: 'cash', label: 'Payment method' },
    pricePerSlot: { type: 'money', label: 'Price per slot' },
    notes: { type: 'text', max: 500, default: '' },
    matchType: { type: 'enum', values: MATCH_TYPES, default: 'friendly', label: 'Match type' },
    seriesLabel: { type: 'string', max: 160 },
    skipConflicts: { type: 'bool', default: false },
    dryRun: { type: 'bool', default: false }
};

const DAY_NAMES = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const SLOT_PERIODS = SLOT_SECTIONS.map(s => s.key);
const HHMM = /^([01]\d|2[0-3]):[0-5]\d$|^24:00$/;

/** Arena settings + pricing rules (admin Settings and Slot Pricing pages). Every field is optional on update. */
export const SETTINGS_SCHEMA = {
    businessName: { type: 'string', max: 100 },
    tagline: { type: 'string', max: 160 },
    phone: { type: 'string', max: 30 },
    phoneFormatted: { type: 'string', max: 40 },
    whatsappUrl: { type: 'url', label: 'WhatsApp link' },
    email: { type: 'email', label: 'Email' },
    address: { type: 'string', max: 240 },
    metroStation: { type: 'string', max: 100 },
    metroDetails: { type: 'text', max: 300 },
    googleMapsUrl: { type: 'url', label: 'Google Maps link' },
    facebookUrl: { type: 'url', label: 'Facebook link' },
    instagramUrl: { type: 'url', label: 'Instagram link' },
    // Shown as plain text in the footer ("bookcrossbar.com"), so it is not required to be a full http(s) link
    website: { type: 'string', max: 120, label: 'Website' },
    openingHours: { type: 'string', max: 120 },
    aboutText: { type: 'text', max: 2000 },
    morningSlotPrice: { type: 'money', label: 'Morning price' },
    afternoonSlotPrice: { type: 'money', label: 'Afternoon price' },
    eveningSlotPrice: { type: 'money', label: 'Evening price' },
    weekendSurcharge: { type: 'money', label: 'Weekend surcharge' },
    advanceAmount: { type: 'money', min: 1, label: 'Advance amount' },
    holdMinutes: { type: 'int', min: 5, max: 120, label: 'Hold minutes' },
    bookingWindowDays: { type: 'int', min: 1, max: 365, label: 'Booking window (days)' },
    cancellationHours: { type: 'int', min: 0, max: 168, label: 'Cancellation window (hours)' },
    weekendDays: { type: 'stringArray', maxItems: 7, itemMax: 10, label: 'Weekend days' },
    approveResultsFirst: { type: 'bool', label: 'Approve results first' },
    bookingEnabled: { type: 'bool', label: 'Online booking status' },
    bookingClosedUntil: { type: 'date', label: 'Booking closed through date' }
};

/** The daily slot price table. Returns { value } (cleaned) or { error }. */
export function validateSlotPrices(slots) {
    if (!Array.isArray(slots) || slots.length !== SLOT_COUNT) return { error: `Slot prices must contain exactly ${SLOT_COUNT} slots.` };
    const seen = new Set();
    const out = [];
    for (const s of slots) {
        const n = Number(s?.slotNumber);
        if (!Number.isInteger(n) || n < 1 || n > SLOT_COUNT || seen.has(n)) return { error: `Slot numbers must be 1 to ${SLOT_COUNT} with no repeats.` };
        seen.add(n);
        if (!SLOT_START_REGEX.test(String(s.startTime || '')) || !HHMM.test(String(s.endTime || ''))) return { error: `Slot ${n} needs start and end times like 18:00.` };
        const weekday = Number(s.weekdayPrice);
        const weekend = Number(s.weekendPrice);
        // Regular ("actual") prices are optional; blank or 0 means the slot has no struck-through price
        const weekdayActual = Number(s.weekdayActualPrice) || 0;
        const weekendActual = Number(s.weekendActualPrice) || 0;
        if (![weekday, weekend, weekdayActual, weekendActual].every(p => Number.isFinite(p) && p >= 0 && p <= 100000)) return { error: `Slot ${n} prices must be between 0 and 100000.` };
        if (!SLOT_PERIODS.includes(s.period)) return { error: `Slot ${n} needs a section: ${SLOT_SECTIONS.map(x => x.label).join(', ')}.` };
        out.push({
            slotNumber: n,
            startTime: toSlotStart(s.startTime),
            endTime: s.endTime,
            displayTime: String(s.displayTime || '').slice(0, 40),
            period: s.period,
            weekdayPrice: weekday,
            weekendPrice: weekend,
            weekdayActualPrice: weekdayActual,
            weekendActualPrice: weekendActual
        });
    }
    return { value: out.sort((a, b) => a.slotNumber - b.slotNumber) };
}

const DISCOUNT_SCHEMA = {
    enabled: { type: 'bool', default: false, label: 'Discount status' },
    label: { type: 'string', max: 40, default: '', label: 'Discount name' },
    mode: { type: 'enum', values: DISCOUNT_MODES, default: 'common', label: 'Discount mode' },
    type: { type: 'enum', values: DISCOUNT_TYPES, default: 'percent', label: 'Discount type' },
    value: { type: 'money', default: 0, label: 'Discount value' },
    startDate: { type: 'date', default: '', label: 'Discount start date' },
    endDate: { type: 'date', default: '', label: 'Discount end date' },
    startTime: { type: 'string', default: '', label: 'Discount start time' },
    endTime: { type: 'string', default: '', label: 'Discount end time' }
};
const DISCOUNT_SLOT_SCHEMA = {
    slotNumber: { type: 'int', required: true, min: 1, max: SLOT_COUNT, label: 'Discount slot' },
    type: { type: 'enum', values: DISCOUNT_TYPES, default: 'percent', label: 'Discount type' },
    value: { type: 'money', default: 0, label: 'Discount value' }
};

/** The admin's discount (shape: lib/pricing.js). Returns { value } (cleaned) or { error }. */
export function validateDiscount(raw) {
    if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return { error: 'Discount must be an object.' };
    const { data, error } = validate(raw, DISCOUNT_SCHEMA);
    if (error) return { error };
    if (raw.slots !== undefined && !Array.isArray(raw.slots)) return { error: 'Discount slots must be a list.' };
    const slots = [];
    for (const item of raw.slots || []) {
        const row = validate(item || {}, DISCOUNT_SLOT_SCHEMA);
        if (row.error) return { error: row.error };
        if (slots.some(s => s.slotNumber === row.data.slotNumber)) return { error: `Slot ${row.data.slotNumber} has more than one discount.` };
        if (row.data.value > 0) slots.push(row.data);
    }
    for (const rule of [data, ...slots]) {
        if (rule.type === 'percent' && rule.value >= 100) return { error: 'A percentage discount must be below 100%.' };
    }
    for (const time of [data.startTime, data.endTime]) {
        if (time && !/^([01]\d|2[0-3]):[0-5]\d$/.test(time)) return { error: 'Discount times must look like 18:00.' };
    }
    if (data.startDate && data.endDate && data.endDate < data.startDate) return { error: 'The discount end date is before its start date.' };
    if (data.startTime && data.endTime && arenaMinutes(data.endTime) <= arenaMinutes(data.startTime)) return { error: 'The discount end time must be after its start time.' };
    if (data.enabled && data.mode === 'common' && !data.value) return { error: 'Enter how much the discount takes off.' };
    if (data.enabled && data.mode === 'slot' && !slots.length) return { error: 'Enter a discount for at least one slot.' };
    return { value: { ...data, slots } };
}

/** An error when the discount would give a slot away for nothing (checkout cannot charge ৳0), otherwise ''. */
export function discountPriceError(discount, slotPrices) {
    for (const def of slotPrices) {
        const rule = discountRule(discount, def);
        const free = rule && [def.weekdayPrice, def.weekendPrice].some(p => p > 0 && discountAmount(p, rule) >= p);
        if (free) return `The discount on slot ${def.slotNumber} is as large as its price. Lower the discount.`;
    }
    return '';
}

export const isDayName = (d) => DAY_NAMES.includes(d);

export const BOOKING_ADDON_SCHEMA = {
    name: { type: 'string', required: true, min: 2, max: 100, label: 'Add-on name' },
    description: { type: 'text', max: 200, default: '', label: 'Description' },
    price: { type: 'money', required: true, label: 'Price' },
    iconName: { type: 'string', max: 40, default: '' },
    enabled: { type: 'bool', default: true },
    sortOrder: { type: 'int', min: 0, max: 1000, default: 0 }
};

/**
 * Validate a list of Optional Turf Equipment Add-Ons.
 * Returns `{ value }` (cleaned array) or `{ error }`.
 */
export function validateBookingAddOns(items) {
    if (!Array.isArray(items)) return { error: 'Equipment add-ons must be an array.' };
    if (items.length > 30) return { error: 'You can configure at most 30 equipment add-ons.' };
    const seen = new Set();
    const out = [];
    for (let i = 0; i < items.length; i++) {
        const raw = items[i] || {};
        const name = String(raw.name || '').trim().replace(/\s+/g, ' ');
        if (name.length < 2 || name.length > 100) {
            return { error: `Add-on #${i + 1}: name must be between 2 and 100 characters.` };
        }
        const description = String(raw.description || '').trim().replace(/\s+/g, ' ');
        if (description.length > 200) {
            return { error: `Add-on "${name}": description must be at most 200 characters.` };
        }
        const price = Number(raw.price);
        if (!Number.isFinite(price) || price < 0 || price > 100000) {
            return { error: `Add-on "${name}": price must be between ৳0 and ৳100,000.` };
        }
        let id = String(raw.id || '')
            .trim()
            .toLowerCase()
            .replace(/[^a-z0-9_-]+/g, '-')
            .replace(/^-+|-+$/g, '')
            .slice(0, 40);
        if (!id) {
            id = name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 32) || `addon-${i + 1}`;
        }
        if (seen.has(id)) {
            id = `${id}-${i + 1}`;
        }
        seen.add(id);
        out.push({
            id,
            name,
            description,
            price: Math.round(price),
            enabled: raw.enabled !== false
        });
    }
    return { value: out };
}

export const INVESTOR_SCHEMA = {
    name: { type: 'string', required: true, min: 2, max: 80, label: 'Investor name' },
    email: { type: 'email', label: 'Email' },
    phone: { type: 'phone', required: true, label: 'Phone' },
    sharePercentage: { type: 'number', required: true, min: 0, max: 100, label: 'Share percentage' },
    capitalInvested: { type: 'money', min: 0, max: 1000000000, default: 0, label: 'Invested amount' },
    status: { type: 'enum', values: ['active', 'inactive'] },
    joinedDate: { type: 'date', label: 'Joined date' }
};

export const PAYOUT_METHODS = ['bank_transfer', 'bkash', 'nagad', 'rocket', 'cheque', 'cash'];
export const MOBILE_WALLET_METHODS = ['bkash', 'nagad', 'rocket'];

/** Partner's own payout preference (PUT /api/investors/settings). Method-specific rules live in the route. */
export const INVESTOR_PAYOUT_DETAILS_SCHEMA = {
    method: { type: 'enum', values: PAYOUT_METHODS, label: 'Payout method' },
    accountName: { type: 'string', max: 80, label: 'Account name' },
    accountNumber: { type: 'string', max: 34, label: 'Account number' },
    bankName: { type: 'string', max: 80, label: 'Bank name' },
    branch: { type: 'string', max: 80, label: 'Branch' },
    note: { type: 'string', max: 200, label: 'Note' }
};

export const PAYOUT_SCHEMA = {
    month: { type: 'month', required: true, label: 'Month' },
    amount: { type: 'money', required: true, label: 'Amount' },
    datePaid: { type: 'date', label: 'Date paid' },
    paymentMethod: { type: 'enum', values: PAYOUT_METHODS, default: 'bank_transfer', label: 'Payment method' },
    transactionNote: { type: 'text', max: 200, default: '' },
    allowDuplicate: { type: 'bool', default: false }
};

/** Admin edits to a tournament registration (squad, captain, payment, status). */
export const REGISTRATION_EDIT_SCHEMA = {
    teamName: { type: 'string', min: 2, max: 60, label: 'Team name' },
    captainName: { type: 'string', min: 2, max: 80, label: 'Captain name' },
    captainPhone: { type: 'phone', label: 'Captain phone' },
    captainEmail: { type: 'email', label: 'Captain email' },
    jerseyColor: { type: 'string', max: 30 },
    tournamentTitle: { type: 'string', max: 120 },
    playersList: { type: 'stringArray', maxItems: 12, itemMax: 60, label: 'Players list' },
    playerCount: { type: 'int', min: 1, max: 30, label: 'Player count' },
    paymentMethod: { type: 'enum', values: ['bkash', 'nagad', 'rocket', 'bank', 'card', 'cash', 'pay_at_turf'], label: 'Payment method' },
    transactionId: { type: 'string', max: 80, label: 'Transaction id' },
    amount: { type: 'money', label: 'Amount' },
    notes: { type: 'text', max: 500 },
    status: { type: 'enum', values: ['pending', 'confirmed', 'rejected'], label: 'Status' }
};

export const INVOICE_CATEGORIES = ['booking', 'investor_payout', 'shop_order', 'tournament', 'sponsorship', 'custom'];
export const INVOICE_RECIPIENT_ROLES = ['customer', 'investor', 'organization'];
export const INVOICE_PAYMENT_METHODS = ['cash', 'bkash', 'nagad', 'rocket', 'upay', 'bank_transfer', 'bank', 'card', 'eps', 'cheque', 'unpaid'];

export const INVOICE_SCHEMA = {
    category: { type: 'enum', values: INVOICE_CATEGORIES, default: 'custom', label: 'Invoice category' },
    recipientRole: { type: 'enum', values: INVOICE_RECIPIENT_ROLES, default: 'customer', label: 'Recipient type' },
    recipientName: { type: 'string', required: true, min: 2, max: 100, label: 'Recipient name' },
    recipientPhone: { type: 'string', max: 20, default: '', label: 'Recipient phone' },
    recipientEmail: { type: 'email', label: 'Recipient email' },
    recipientSubtitle: { type: 'string', max: 140, default: '', label: 'Team / organization / subtitle' },
    userId: { type: 'string', max: 40, default: '' },
    investorId: { type: 'string', max: 40, default: '' },
    issueDate: { type: 'date', label: 'Issue date' },
    dueDate: { type: 'date', label: 'Due date' },
    discount: { type: 'money', min: 0, max: 100000000, default: 0, label: 'Discount' },
    tax: { type: 'money', min: 0, max: 100000000, default: 0, label: 'Tax / VAT' },
    paidAmount: { type: 'money', min: 0, max: 100000000, default: 0, label: 'Paid amount' },
    paymentMethod: { type: 'enum', values: INVOICE_PAYMENT_METHODS, default: 'cash', label: 'Payment method' },
    transactionRef: { type: 'string', max: 100, default: '', label: 'Transaction reference' },
    notes: { type: 'text', max: 500, default: '' },
    status: { type: 'enum', values: ['paid', 'partial', 'unpaid', 'disbursed', 'cancelled'], label: 'Status' }
};

/**
 * Validate and compute line-item amounts for a custom invoice.
 * Returns `{ value, subtotal }` or `{ error }`.
 */
export function validateInvoiceItems(items) {
    if (!Array.isArray(items) || items.length === 0) {
        return { error: 'Add at least one invoice line item.' };
    }
    if (items.length > 30) {
        return { error: 'An invoice can contain at most 30 line items.' };
    }
    const cleaned = [];
    let subtotal = 0;
    for (let i = 0; i < items.length; i++) {
        const raw = items[i] || {};
        const description = String(raw.description || '').trim().replace(/\s+/g, ' ');
        if (description.length < 2 || description.length > 160) {
            return { error: `Item #${i + 1}: description must be between 2 and 160 characters.` };
        }
        const meta = String(raw.meta || '').trim().replace(/\s+/g, ' ').slice(0, 120);
        const quantity = Number(raw.quantity ?? 1);
        if (!Number.isFinite(quantity) || quantity < 1 || quantity > 10000) {
            return { error: `Item "${description}": quantity must be between 1 and 10,000.` };
        }
        const unitPrice = Number(raw.unitPrice ?? 0);
        if (!Number.isFinite(unitPrice) || unitPrice < 0 || unitPrice > 100000000) {
            return { error: `Item "${description}": unit price must be ৳0 or more.` };
        }
        const qtyInt = Math.round(quantity * 100) / 100;
        const unitRounded = Math.round(unitPrice);
        const amount = Math.round(qtyInt * unitRounded);
        subtotal += amount;
        cleaned.push({ description, meta, quantity: qtyInt, unitPrice: unitRounded, amount });
    }
    return { value: cleaned, subtotal };
}
