import mongoose, { Schema } from 'mongoose';
import { DEFAULT_ADVANCE_AMOUNT, SCHEDULE_SLOTS_DEFINITION, SLOT_SCHEDULE_VERSION, SLOT_SECTIONS, VENUE_INFO } from '../data/initialData.js';
import { AUDIT_SCHEMA_FIELDS } from '../lib/audit.js';
import { DISCOUNT_MODES, DISCOUNT_TYPES } from '../lib/pricing.js';
const SlotPriceSchema = new Schema({
    slotNumber: { type: Number, required: true },
    startTime: { type: String, required: true },
    endTime: { type: String, required: true },
    displayTime: { type: String, required: true },
    period: { type: String, enum: SLOT_SECTIONS.map(s => s.key), required: true },
    // What the customer pays (the "offer price")
    weekdayPrice: { type: Number, required: true },
    weekendPrice: { type: Number, required: true },
    // Regular ("actual") price, shown struck through while it is higher than the price above. 0 = no offer.
    weekdayActualPrice: { type: Number, default: 0 },
    weekendActualPrice: { type: Number, default: 0 }
}, { _id: false });
/** Time-limited discount on top of the slot prices; the rules live in lib/pricing.js. */
const DiscountSchema = new Schema({
    enabled: { type: Boolean, default: false },
    label: { type: String, trim: true, default: '' },
    mode: { type: String, enum: DISCOUNT_MODES, default: 'common' },
    type: { type: String, enum: DISCOUNT_TYPES, default: 'percent' },
    value: { type: Number, default: 0 },
    slots: {
        type: [new Schema({
            slotNumber: { type: Number, required: true },
            type: { type: String, enum: DISCOUNT_TYPES, default: 'percent' },
            value: { type: Number, required: true }
        }, { _id: false })],
        default: []
    },
    startDate: { type: String, default: '' },
    endDate: { type: String, default: '' },
    startTime: { type: String, default: '' },
    endTime: { type: String, default: '' }
}, { _id: false });
const SettingSchema = new Schema({
    businessName: { type: String, default: VENUE_INFO.businessName },
    tagline: { type: String, default: VENUE_INFO.tagline },
    phone: { type: String, default: VENUE_INFO.phone },
    phoneFormatted: { type: String, default: VENUE_INFO.phoneFormatted },
    whatsappUrl: { type: String, default: VENUE_INFO.whatsappUrl },
    email: { type: String, default: VENUE_INFO.email },
    address: { type: String, default: VENUE_INFO.address },
    metroStation: { type: String, default: VENUE_INFO.metroStation },
    metroDetails: { type: String, default: VENUE_INFO.metroDetails },
    googleMapsUrl: { type: String, default: VENUE_INFO.googleMapsUrl },
    facebookUrl: { type: String, default: VENUE_INFO.facebookUrl },
    instagramUrl: { type: String, default: VENUE_INFO.instagramUrl },
    website: { type: String, default: 'bookcrossbar.com' },
    openingHours: { type: String, default: VENUE_INFO.openingHours },
    aboutText: { type: String, default: VENUE_INFO.aboutText },
    // Pricing & Rules
    slotPrices: {
        type: [SlotPriceSchema],
        default: SCHEDULE_SLOTS_DEFINITION
    },
    discount: { type: DiscountSchema, default: () => ({}) },
    // Tracks one-time initial seed of the BookingAddOn collection (models/booking-addon-model.js)
    bookingAddOnsSeeded: { type: Boolean, default: false },
    // Which built-in slot schedule this document was last brought in line with (see getOrCreateSettings)
    slotScheduleVersion: { type: Number, default: 1 },
    morningSlotPrice: { type: Number, default: 2200 },
    afternoonSlotPrice: { type: Number, default: 2600 },
    eveningSlotPrice: { type: Number, default: 3500 },
    weekendSurcharge: { type: Number, default: 500 },
    advanceAmount: { type: Number, default: DEFAULT_ADVANCE_AMOUNT },
    // True once a stored advance from the old BDT 500 default has been raised (see getOrCreateSettings)
    advanceDefaultApplied: { type: Boolean, default: false },
    holdMinutes: { type: Number, default: 10 },
    bookingWindowDays: { type: Number, default: 60 },
    cancellationHours: { type: Number, default: 24 },
    weekendDays: { type: [String], default: ['Friday', 'Saturday'] },
    approveResultsFirst: { type: Boolean, default: false },
    // Online booking status control: true (default) = open normally; false = paused (all dates, or through bookingClosedUntil inclusive)
    bookingEnabled: { type: Boolean, default: true },
    bookingClosedUntil: { type: String, trim: true, default: '' },
    // EPS Payment Gateway configuration (never exposed in public toJSON; managed via admin /api/settings/payment)
    epsUsername: { type: String, trim: true, default: '' },
    epsPassword: { type: String, default: '' },
    epsHashKey: { type: String, trim: true, default: '' },
    epsMerchantId: { type: String, trim: true, default: '' },
    epsStoreId: { type: String, trim: true, default: '' },
    epsSandbox: { type: Boolean, default: true },
    // SMS Gateway (sms.net.bd) configuration (never exposed in public toJSON; managed via /api/sms)
    smsApiKey: { type: String, trim: true, default: '' },
    smsSenderId: { type: String, trim: true, default: '' },
    ...AUDIT_SCHEMA_FIELDS
}, {
    timestamps: true,
    toJSON: {
        transform(_doc, ret) {
            ret.id = ret._id.toString();
            delete ret.epsUsername;
            delete ret.epsPassword;
            delete ret.epsHashKey;
            delete ret.epsMerchantId;
            delete ret.epsStoreId;
            delete ret.epsSandbox;
            delete ret.smsApiKey;
            delete ret.smsSenderId;
            return ret;
        }
    }
});
/**
 * Singleton getter: ensures a default configuration document exists
 */
SettingSchema.statics.getOrCreateSettings = async function () {
    let doc = await this.findOne();
    if (!doc) {
        doc = await this.create({
            slotPrices: SCHEDULE_SLOTS_DEFINITION,
            slotScheduleVersion: SLOT_SCHEDULE_VERSION,
            advanceDefaultApplied: true,
            createdBy: 'System',
            updatedBy: 'System'
        });
        console.log('✅ Initialized default Crossbar Metro Arena Setting document in MongoDB');
        return doc;
    }
    // One-time upgrade: when the built-in schedule changes (new kick-off times / price list), the stored
    // slots are replaced with it once. Prices edited by the admin afterwards are kept as usual.
    if ((Number(doc.slotScheduleVersion) || 1) < SLOT_SCHEDULE_VERSION) {
        const previousVersion = Number(doc.slotScheduleVersion) || 1;
        doc.slotPrices = SCHEDULE_SLOTS_DEFINITION;
        // Only replace the opening hours when they still read as one of the previous defaults
        if (!doc.openingHours || /^(6:00 AM\s*[–-]\s*12:00 AM|6:30 AM\s*[–-]\s*12:30 AM)/i.test(doc.openingHours)) doc.openingHours = VENUE_INFO.openingHours;
        doc.slotScheduleVersion = SLOT_SCHEDULE_VERSION;
        await doc.save();
        console.log(`✅ Slot schedule upgraded from v${previousVersion} to v${SLOT_SCHEDULE_VERSION} (new kick-off times, sections and prices)`);
    }
    // One-time upgrade: the default advance went from BDT 500 to 1,000, but documents created before that kept
    // 500. An amount the admin chose, before or after this runs, is left alone.
    if (!doc.advanceDefaultApplied) {
        if (!(doc.advanceAmount > 0) || doc.advanceAmount === 500) doc.advanceAmount = DEFAULT_ADVANCE_AMOUNT;
        doc.advanceDefaultApplied = true;
        await doc.save();
    }
    if (!doc.googleMapsUrl || doc.googleMapsUrl === 'https://maps.google.com/?q=23.8762,90.3792') {
        doc.googleMapsUrl = VENUE_INFO.googleMapsUrl;
        await doc.save();
    }
    return doc;
};
export const Setting = mongoose.models.Setting ||
    mongoose.model('Setting', SettingSchema);
export default Setting;
