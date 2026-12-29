'use client';
import { useEffect, useMemo, useState } from 'react';
import { COURTS, SLOT_SECTIONS } from '../../data/initialData';
import { useArena, usePublicList, todayDhaka } from '../../context/ArenaContext';
import { addDaysIso, isDateClosedForBooking, isWeekendDate, nowDhakaMinutes, parseLocalDate, timeToMinutes } from '../../lib/dateUtils';
import { actualPriceOf, slotDefinitions } from '../../lib/rateCard';

// Prices, times and rules come from the shared rate card; re-exported so the home sections import one module.
export { actualPriceOf, advanceOf, bdt, clock12, clockShort, maxDiscount, openingWindow, periodSummary, periodTiers, rangeShort, slotDefinitions } from '../../lib/rateCard';

/** Booking statuses that occupy a slot (same list the booking page and the server use). */
export const ACTIVE_STATUSES = ['pending_payment', 'confirmed_unpaid', 'paid_advance', 'paid_full', 'needs_refund'];

/** The five sections of the day (early morning … night). */
export const PERIODS = SLOT_SECTIONS;

export const PRIMARY_COURT = COURTS[0];

/** Builds the slots of one date with their live status and price. `known`: the live bookings have arrived. */
export function buildSlots({ date, today, bookings, pricing, known = true }) {
    const nowMins = nowDhakaMinutes();
    const weekend = isWeekendDate(date, pricing?.weekendDays);
    const defs = slotDefinitions(pricing);
    const dayPrices = defs.map(d => Number(weekend ? d.weekendPrice : d.weekdayPrice) || 0);
    const maxPrice = Math.max(...dayPrices);
    const hasPeak = maxPrice > Math.min(...dayPrices); // a flat price list has no peak rate
    const closedByAdmin = isDateClosedForBooking(date, pricing);
    return defs.map((def) => {
        const price = Number(weekend ? def.weekendPrice : def.weekdayPrice) || 0;
        const booking = (bookings || []).find(b => b.date === date && Number(b.slotNumber) === Number(def.slotNumber) && ACTIVE_STATUSES.includes(b.paymentStatus));
        const passed = date < today || (date === today && nowMins >= timeToMinutes(def.startTime));
        let status = 'available';
        if (booking && booking.paymentStatus === 'pending_payment') status = 'on_hold';
        else if (booking) status = 'booked';
        else if (closedByAdmin) status = 'booked';
        else if (passed) status = 'time_passed';
        else if (!known) status = 'checking'; // never offer a slot as free before the bookings are known
        return {
            id: `slot-${date}-${def.slotNumber}`,
            slotNumber: def.slotNumber,
            courtId: PRIMARY_COURT.id,
            startTime: def.startTime,
            endTime: def.endTime,
            displayTime: def.displayTime,
            durationMinutes: 90,
            period: def.period,
            price,
            actualPrice: actualPriceOf(def, weekend), // 0 when there is no offer on this slot
            weekdayPrice: Number(def.weekdayPrice),
            weekendPrice: Number(def.weekendPrice),
            isPeak: hasPeak && price === maxPrice,
            status,
            closedByAdmin: !booking && closedByAdmin
        };
    });
}

/**
 * Live availability for the home page: today's date (Dhaka), the bookable window and a slot
 * builder that re-evaluates every minute and refreshes from the server every 60 seconds.
 */
export function useAvailability() {
    const { bookings, pricing, refreshBookings } = useArena();
    const { status } = usePublicList('bookings');
    const known = status === 'ready';
    const today = useMemo(() => todayDhaka(), []);
    const windowDays = Number(pricing.bookingWindowDays) > 0 ? Number(pricing.bookingWindowDays) : 60;
    const lastDate = useMemo(() => addDaysIso(today, windowDays), [today, windowDays]);
    const [tick, setTick] = useState(0);
    const [secondsToRefresh, setSecondsToRefresh] = useState(60);
    const [refreshing, setRefreshing] = useState(false);

    useEffect(() => {
        const timer = setInterval(() => {
            setSecondsToRefresh((prev) => {
                if (prev <= 1) {
                    refreshBookings().catch(() => { /* keep the last known grid */ });
                    return 60;
                }
                return prev - 1;
            });
            setTick(Math.floor(Date.now() / 60000));
        }, 1000);
        return () => clearInterval(timer);
    }, [refreshBookings]);

    const refreshNow = async () => {
        setRefreshing(true);
        try { await refreshBookings(); } finally { setRefreshing(false); setSecondsToRefresh(60); }
    };

    const slotsFor = useMemo(
        () => (date) => buildSlots({ date, today, bookings, pricing, known }),
        // eslint-disable-next-line react-hooks/exhaustive-deps
        [today, bookings, pricing, known, tick]
    );
    const todaySlots = useMemo(() => slotsFor(today), [slotsFor, today]);

    return { today, lastDate, windowDays, slotsFor, todaySlots, status, secondsToRefresh, refreshing, refreshNow };
}

/** { iso, weekday: 'Sat', day: 14, month: 'Nov', isToday } */
export function dayParts(iso, today) {
    const d = parseLocalDate(iso);
    return {
        iso,
        weekday: d.toLocaleDateString('en-US', { weekday: 'short' }),
        day: d.getDate(),
        month: d.toLocaleDateString('en-US', { month: 'short' }),
        year: d.getFullYear(),
        isToday: iso === today
    };
}

/** "Sat, 14 Nov 2026" */
export function longDate(iso) {
    const p = dayParts(iso);
    return `${p.weekday}, ${p.day} ${p.month} ${p.year}`;
}
