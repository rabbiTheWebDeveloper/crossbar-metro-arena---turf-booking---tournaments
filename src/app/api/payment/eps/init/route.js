import { NextResponse } from 'next/server';
import { readJson } from '@/lib/validate';
import { connectToDatabase } from '@/lib/mongodb';
import { Booking } from '@/models/booking-model';
import { publicBaseUrl } from '@/lib/baseUrl';
import { getEpsConfig, initiateEpsBookingPayment } from '@/service/eps-service';
import { optionalAuth, cleanPhone, rateLimit } from '@/lib/apiAuth';
import { applyUpdateAudit, stampCreate } from '@/lib/audit';
import {
    loadPricing, slotDefinition, slotPrice, resolveAddOns, validateBookingDate,
    generateBookingCode, expireStaleHolds, findActiveBooking, isDateClosedForBooking, isIsoDate
} from '@/lib/booking';
import { UNNAMED_TEAM } from '@/data/initialData';

/**
 * POST /api/payment/eps/init
 * Creates a server-priced booking hold (`pending_payment`) and opens an EPS checkout session
 * for the exact server-computed payable amount.
 */
export async function POST(request) {
    try {
        const limited = rateLimit(request, 'eps-payment-init', 12, 10 * 60 * 1000);
        if (limited) return limited;

        const { body, error: jsonError } = await readJson(request);
        if (jsonError) return jsonError;
        const pb = body.pendingBooking || body;
        const slotNumber = Number(pb.slotNumber);
        const captainName = String(pb.captainName || '').trim();
        const teamName = String(pb.teamName || '').trim() || UNNAMED_TEAM;
        const phone = cleanPhone(pb.captainPhone);

        if (!pb.date || !slotNumber || !captainName) {
            return NextResponse.json(
                { error: 'Match date, slot and your name are required.' },
                { status: 400 }
            );
        }
        if (!/^01[3-9]\d{8}$/.test(phone)) {
            return NextResponse.json(
                { error: 'Enter a valid 11-digit Bangladeshi mobile number (e.g. 01711223344).' },
                { status: 400 }
            );
        }

        await connectToDatabase();
        const epsCfg = await getEpsConfig();
        if (!epsCfg.configured) {
            console.error('[EPS init] Not configured:', {
                source: epsCfg.source,
                missingFields: epsCfg.missingFields,
                configError: epsCfg.configError || '',
                vercelEnv: process.env.VERCEL_ENV || process.env.NODE_ENV || ''
            });
            return NextResponse.json(
                {
                    error: epsCfg.configError
                        ? `EPS gateway config is invalid: ${epsCfg.configError} Fix it in Admin Settings -> EPS Payment Gateway (or EPS_* in .env).`
                        : 'EPS online payment is not configured yet. Please configure EPS in Admin Settings or pay at the arena counter.'
                },
                { status: 503 }
            );
        }

        await expireStaleHolds();
        const pricing = await loadPricing();

        const dateError = validateBookingDate(pb.date, pricing.bookingWindowDays);
        if (dateError) return NextResponse.json({ error: dateError }, { status: 400 });
        if (isDateClosedForBooking(pb.date, pricing)) {
            const msg = pricing.bookingClosedUntil && isIsoDate(pricing.bookingClosedUntil)
                ? `Online booking is currently closed through ${pricing.bookingClosedUntil}. Slots after ${pricing.bookingClosedUntil} are open for booking.`
                : 'Online booking is currently paused by the arena. Please try again later or contact the arena desk.';
            return NextResponse.json({ error: msg }, { status: 403 });
        }
        const def = slotDefinition(pricing.slotPrices, slotNumber);
        if (!def) return NextResponse.json({ error: 'Invalid slot number.' }, { status: 400 });

        const existing = await findActiveBooking(pb.date, slotNumber);
        if (existing) {
            let error = 'This slot has already been reserved by another squad. Please select an alternate slot.';
            if (existing.paymentStatus === 'pending_payment') {
                const minutesLeft = Math.max(1, Math.ceil((Number(existing.holdExpiresAt) - Date.now()) / 60000) || 1);
                // Their own payment page may still be open, so the first hold has to end before a second one can start
                error = cleanPhone(existing.captainPhone) === phone
                    ? `You already started a payment for this slot. Finish it on the payment page, or try again in ${minutesLeft} minute${minutesLeft === 1 ? '' : 's'}.`
                    : 'Another customer is paying for this slot right now. Please try again in a few minutes or pick another slot.';
            }
            return NextResponse.json({ error }, { status: 409 });
        }

        // Server-computed pricing (client prices are never trusted)
        const courtPrice = slotPrice(pricing, pb.date, slotNumber);
        const { addOns, addOnsPrice } = resolveAddOns(pb.addOns, pricing.bookingAddOns);
        const totalPrice = courtPrice + addOnsPrice;
        const paymentType = pb.paymentType === 'full_payment' ? 'full_payment' : 'advance_500';
        const payableAmount = paymentType === 'full_payment' ? totalPrice : Math.min(pricing.advanceAmount, totalPrice);

        const user = await optionalAuth(request);
        const holdExpiresAt = Date.now() + pricing.holdMinutes * 60 * 1000;

        let booking = null;
        for (let attempt = 0; attempt < 3 && !booking; attempt++) {
            try {
                booking = await Booking.create({
                    bookingCode: generateBookingCode('CMA'),
                    courtId: 'main-turf',
                    courtName: 'Crossbar Metro Arena (Main Turf)',
                    date: pb.date,
                    slotNumber,
                    startTime: def.startTime,
                    endTime: def.endTime,
                    displayTime: def.displayTime,
                    captainName,
                    captainPhone: phone,
                    teamName,
                    playerCount: Number(pb.playerCount) || 14,
                    matchType: ['friendly', 'competitive', 'practice', 'corporate'].includes(pb.matchType) ? pb.matchType : 'friendly',
                    addOns,
                    courtPrice,
                    addOnsPrice,
                    totalPrice,
                    paymentType,
                    advanceAmount: 0,
                    dueAmount: totalPrice,
                    paymentMethod: 'eps',
                    paymentGateway: 'eps',
                    paymentStatus: 'pending_payment',
                    expectedAmount: payableAmount,
                    holdExpiresAt,
                    isWalkIn: false,
                    notes: pb.notes ? String(pb.notes).slice(0, 300) : '',
                    ...stampCreate(user, { fallback: `${captainName} (Online)` })
                });
            } catch (e) {
                if (e && e.code === 11000 && String(e.message).includes('bookingCode')) continue;
                if (e && e.code === 11000) {
                    return NextResponse.json(
                        { error: 'That slot was taken a moment ago. Please choose another slot.' },
                        { status: 409 }
                    );
                }
                throw e;
            }
        }
        if (!booking) {
            return NextResponse.json({ error: 'Could not reserve the slot, please retry.' }, { status: 500 });
        }

        const forwardedFor = request.headers.get('x-forwarded-for') || '';
        const ipAddress = forwardedFor.split(',')[0].trim() || '127.0.0.1';

        let session;
        try {
            session = await initiateEpsBookingPayment({
                booking,
                payableAmount,
                customerEmail: pb.customerEmail || user?.email || '',
                baseUrl: publicBaseUrl(request.url),
                ipAddress
            });
        } catch (gwErr) {
            // Release the slot hold if EPS initialization fails
            booking.paymentStatus = 'cancelled';
            booking.notes = `EPS init failed: ${gwErr.message}`;
            applyUpdateAudit(booking, user, { fallback: 'EPS Gateway' });
            await booking.save();
            throw gwErr;
        }

        return NextResponse.json({
            success: true,
            gateway: 'eps',
            gatewayUrl: session.redirectUrl,
            tranId: session.merchantTransactionId,
            merchantTransactionId: session.merchantTransactionId,
            epsTransactionId: session.epsTransactionId,
            sandbox: session.sandbox,
            bookingCode: booking.bookingCode,
            amount: payableAmount,
            totalPrice,
            dueAfterPayment: Math.max(0, totalPrice - payableAmount),
            holdExpiresAt
        });
    } catch (err) {
        console.error('EPS Session Init Error:', err);
        return NextResponse.json(
            { error: err.message || 'Failed to initiate EPS payment gateway' },
            { status: 500 }
        );
    }
}
