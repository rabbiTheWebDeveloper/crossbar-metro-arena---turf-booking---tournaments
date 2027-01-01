import { NextResponse } from 'next/server';
import { connectToDatabase } from '@/lib/mongodb';
import { Setting } from '@/models/setting-model';
import { requirePermission, can } from '@/lib/apiAuth';
import { applyUpdateAudit } from '@/lib/audit';
import { readJson, validate, badRequest, errorResponse } from '@/lib/validate';
import { SETTINGS_SCHEMA, validateSlotPrices, validateDiscount, discountPriceError, isDayName } from '@/lib/schemas';
import { isEpsConfigured } from '@/service/eps-service';

const BOOKING_STATUS_KEYS = ['bookingEnabled', 'bookingClosedUntil'];
const PRICING_KEYS = ['slotPrices', 'discount', 'morningSlotPrice', 'afternoonSlotPrice', 'eveningSlotPrice', 'weekendSurcharge', 'advanceAmount', 'holdMinutes', 'bookingWindowDays', 'cancellationHours', 'weekendDays', 'approveResultsFirst', ...BOOKING_STATUS_KEYS];

/** Split one Setting document into the two shapes the client uses. */
function shape(settings, paymentGateways) {
    const json = typeof settings.toJSON === 'function' ? settings.toJSON() : settings;
    const pricing = {};
    for (const k of PRICING_KEYS) pricing[k] = json[k];
    return { settings: json, pricing, ...(paymentGateways ? { paymentGateways } : {}) };
}

async function gatewaySummary() {
    // EPS is the only online payment gateway.
    const eps = await isEpsConfigured();
    return { eps, active: eps ? 'eps' : 'none' };
}

export async function GET() {
    try {
        await connectToDatabase();
        const [settings, paymentGateways] = await Promise.all([
            Setting.getOrCreateSettings(),
            gatewaySummary()
        ]);
        return NextResponse.json({ success: true, ...shape(settings, paymentGateways) });
    } catch (err) {
        return errorResponse(err, 'GET /api/settings');
    }
}

export async function PUT(request) {
    try {
        // Venue details need settings; prices/rules need pricing; booking on/off toggle also allows bookings permission
        const { user, denied } = await requirePermission(request, ['settings', 'pricing', 'bookings']);
        if (denied) return denied;

        const { body: raw, error: jsonError } = await readJson(request);
        if (jsonError) return jsonError;
        // Accept flat fields, { pricing: {...} } or { settings: {...} }
        const merged = { ...(raw.settings || {}), ...(raw.pricing || {}), ...raw };
        delete merged.settings;
        delete merged.pricing;

        const { data, error } = validate(merged, SETTINGS_SCHEMA, { partial: true });
        if (error) return badRequest(error);

        const keys = Object.keys(data);
        const touchesBookingStatus = keys.some(k => BOOKING_STATUS_KEYS.includes(k));
        const touchesPricingOnly = merged.slotPrices !== undefined || merged.discount !== undefined || keys.some(k => PRICING_KEYS.includes(k) && !BOOKING_STATUS_KEYS.includes(k));
        const touchesVenue = keys.some(k => !PRICING_KEYS.includes(k));
        if (
            (touchesPricingOnly && !can(user, 'pricing')) ||
            (touchesVenue && !can(user, 'settings')) ||
            (touchesBookingStatus && !can(user, ['bookings', 'pricing', 'settings']))
        ) {
            return NextResponse.json({ error: 'You do not have permission to change those settings.' }, { status: 403 });
        }

        if (data.weekendDays && !data.weekendDays.every(isDayName)) return badRequest('Weekend days must be full day names such as Friday.');

        let slotPrices;
        if (Array.isArray(merged.slotPrices) && merged.slotPrices.length > 0) {
            const checked = validateSlotPrices(merged.slotPrices);
            if (checked.error) return badRequest(checked.error);
            slotPrices = checked.value;
        } else if (merged.slotPrices !== undefined && !Array.isArray(merged.slotPrices)) {
            return badRequest('Slot prices must be a list of slots.');
        }

        let discount;
        if (merged.discount !== undefined) {
            const checked = validateDiscount(merged.discount);
            if (checked.error) return badRequest(checked.error);
            discount = checked.value;
        }

        await connectToDatabase();
        const settings = await Setting.getOrCreateSettings();
        settings.set(data);
        if (slotPrices) settings.slotPrices = slotPrices;
        if (discount) settings.discount = discount;
        if (slotPrices || discount) {
            const priceError = discountPriceError(settings.discount, settings.slotPrices);
            if (priceError) return badRequest(priceError);
        }
        applyUpdateAudit(settings, user, { fallback: 'Admin Desk', backfillUserId: true });
        await settings.save();

        return NextResponse.json({
            success: true,
            message: 'Arena settings and slot pricing updated.',
            ...shape(settings)
        });
    } catch (err) {
        return errorResponse(err, 'PUT /api/settings');
    }
}
