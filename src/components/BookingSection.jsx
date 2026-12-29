'use client';
import React, { useState, useMemo, useEffect, useCallback } from 'react';
import { SLOT_COUNT, SLOT_SECTIONS, UNNAMED_TEAM } from '../data/initialData';
import { useArena, usePublicList, todayDhaka } from '../context/ArenaContext';
import { Calendar, RefreshCw, ChevronLeft, ChevronRight } from 'lucide-react';
import { BookingModal } from './BookingModal';
import {
    parseLocalDate, toIsoLocal, addDaysIso, isWeekendDate, weekendDaysLabel, formatIsoDate,
    nowDhakaMinutes, timeToMinutes, isDateClosedForBooking
} from '../lib/dateUtils';
import { actualPriceOf, bdt, slotDefinitions } from '../lib/rateCard';

const ACTIVE_STATUSES = ['pending_payment', 'confirmed_unpaid', 'paid_advance', 'paid_full', 'needs_refund'];

/** Why a slot cannot be booked, in the customer's words. */
const slotNote = (slot) => {
    if (slot.status === 'on_hold') return 'Someone is paying for it now';
    if (slot.status === 'time_passed') return 'Kick-off has passed';
    return slot.bookedTeam && slot.bookedTeam !== UNNAMED_TEAM ? `Booked by ${slot.bookedTeam}` : 'Booked';
};

/** One slot: a compact row on phones, a card from the tablet size up. */
function SlotCard({ slot, onBook }) {
    const checking = slot.status === 'checking'; // price and time are known, the bookings are not yet
    const open = slot.status === 'available' || checking;
    return (
        <li className={`flex items-center justify-between gap-3 rounded-2xl border px-4 py-3 md:min-h-[136px] md:flex-col md:items-stretch md:p-5 ${open ? 'border-emerald-500/35 bg-slate-900/80' : 'border-white/5 bg-white/[0.02]'}`}>
            <div className="min-w-0">
                <div className={`text-base font-bold ${open ? 'text-white' : 'text-slate-400'}`}>{slot.displayTime}</div>
                {open ? (
                    <div className="mt-0.5 text-[15px] font-semibold text-emerald-300">
                        {bdt(slot.price)}
                        {slot.actualPrice > 0 ? <s className="ml-2 text-sm font-normal text-slate-400">{bdt(slot.actualPrice)}</s> : null}
                    </div>
                ) : <div className="mt-0.5 truncate text-sm text-slate-400">{slotNote(slot)}</div>}
            </div>
            {open ? (
                <button type="button" disabled={checking} onClick={() => onBook(slot)} aria-label={checking ? undefined : `Book ${slot.displayTime} for ${bdt(slot.price)}`} className="min-h-11 shrink-0 rounded-xl bg-emerald-500 px-5 text-[15px] font-bold text-slate-950 transition-colors hover:bg-emerald-400 cursor-pointer disabled:cursor-default disabled:bg-white/10 disabled:text-slate-300">
                    {checking ? 'Checking…' : 'Book'}
                </button>
            ) : null}
        </li>
    );
}

const monthOf = (iso) => {
    const d = parseLocalDate(iso);
    return { year: d.getFullYear(), month: d.getMonth() };
};

/**
 * Online booking: pick a date, then a slot. Availability always comes from the server's bookings.
 *   serverToday: the date in the server's HTML, which can be some minutes (or a quiet night) old
 */
export const BookingSection = ({ serverToday }) => {
    const { pricing, currentUser, refreshBookings, showNotice, siteSettings } = useArena();
    const { list: bookings, status } = usePublicList('bookings');

    // Booking window (Dhaka calendar). The first render repeats the server's date; the real one takes over right after.
    const [todayStr, setTodayStr] = useState(() => serverToday || todayDhaka());
    const windowDays = Number(pricing.bookingWindowDays) > 0 ? Number(pricing.bookingWindowDays) : 60;
    const maxDateStr = useMemo(() => addDaysIso(todayStr, windowDays), [todayStr, windowDays]);
    const weekendLabel = weekendDaysLabel(pricing.weekendDays);

    const [selectedDate, setSelectedDate] = useState(todayStr);
    const [selectedPeriod, setSelectedPeriod] = useState('all');
    const [selectedSlotForBooking, setSelectedSlotForBooking] = useState(null);
    const [isRefreshing, setIsRefreshing] = useState(false);
    const [showMonth, setShowMonth] = useState(false); // phones only: the month calendar opens on request
    const [browsedMonth, setBrowsedMonth] = useState(null); // set by the month arrows; otherwise the chosen day's month
    const calendarMonth = useMemo(() => browsedMonth || monthOf(selectedDate), [browsedMonth, selectedDate]);
    // Re-render once a minute so "time passed" flips over without a reload
    const [clockTick, setClockTick] = useState(0);

    const selectDate = useCallback((iso) => {
        if (!iso || iso < todayStr || iso > maxDateStr) return;
        setSelectedDate(iso);
        setBrowsedMonth(null);
    }, [todayStr, maxDateStr]);

    const doRefresh = useCallback(async () => {
        setIsRefreshing(true);
        try { await refreshBookings(); } finally { setIsRefreshing(false); }
    }, [refreshBookings]);

    // The visitor's date now, and real availability again every minute (also past midnight, when the date changes)
    useEffect(() => {
        const syncToday = () => {
            const now = todayDhaka();
            setTodayStr(now);
            setSelectedDate(prev => (prev < now ? now : prev));
        };
        syncToday();
        const interval = setInterval(() => {
            syncToday();
            setClockTick(Math.floor(Date.now() / 60000));
            refreshBookings().catch(() => { /* keep the last known slots */ });
        }, 60000);
        return () => clearInterval(interval);
    }, [refreshBookings]);

    // Quick picker for the next 7 days
    const next7Days = useMemo(() => {
        const dates = [];
        for (let i = 0; i < 7; i++) {
            const iso = addDaysIso(todayStr, i);
            const d = parseLocalDate(iso);
            dates.push({
                iso,
                dayName: d.toLocaleDateString('en-US', { weekday: 'short' }),
                dayNum: d.getDate(),
                monthName: d.toLocaleDateString('en-US', { month: 'short' }),
                isWeekend: isWeekendDate(iso, pricing.weekendDays),
                disabled: iso > maxDateStr
            });
        }
        return dates;
    }, [todayStr, maxDateStr, pricing.weekendDays]);

    const isWeekendSelected = useMemo(() => isWeekendDate(selectedDate, pricing.weekendDays), [selectedDate, pricing.weekendDays]);

    // Month calendar with per-day availability colour (counts every active booking incl. holds)
    const daysInMonthGrid = useMemo(() => {
        const { year, month } = calendarMonth;
        const firstDayIndex = new Date(year, month, 1).getDay();
        const daysInCurrentMonth = new Date(year, month + 1, 0).getDate();
        const days = [];
        for (let d = 1; d <= daysInCurrentMonth; d++) {
            const iso = toIsoLocal(new Date(year, month, d));
            const closedByAdmin = isDateClosedForBooking(iso, pricing);
            const bookedCount = closedByAdmin ? SLOT_COUNT : bookings.filter(b => b.date === iso && ACTIVE_STATUSES.includes(b.paymentStatus)).length;
            const freeSlots = Math.max(0, SLOT_COUNT - bookedCount);
            const statusColor = freeSlots === 0 ? 'full' : freeSlots <= 6 ? 'few' : 'many';
            days.push({ dayNum: d, iso, freeSlots, statusColor, disabled: iso < todayStr || iso > maxDateStr });
        }
        return { firstDayIndex, days };
    }, [calendarMonth, bookings, todayStr, maxDateStr, pricing]);

    const monthBounds = useMemo(() => {
        const first = parseLocalDate(todayStr);
        const last = parseLocalDate(maxDateStr);
        return {
            min: first.getFullYear() * 12 + first.getMonth(),
            max: last.getFullYear() * 12 + last.getMonth()
        };
    }, [todayStr, maxDateStr]);
    const currentMonthIndex = calendarMonth.year * 12 + calendarMonth.month;
    const canGoPrev = currentMonthIndex > monthBounds.min;
    const canGoNext = currentMonthIndex < monthBounds.max;
    const shiftMonth = (delta) => {
        const next = currentMonthIndex + delta;
        if (next < monthBounds.min || next > monthBounds.max) return;
        setBrowsedMonth({ year: Math.floor(next / 12), month: next % 12 });
    };

    // The day's slots for the chosen date
    const slots = useMemo(() => {
        const nowMins = nowDhakaMinutes();
        const isPastDate = selectedDate < todayStr;
        const isToday = selectedDate === todayStr;
        const closedByAdmin = isDateClosedForBooking(selectedDate, pricing);
        const known = status === 'ready';
        return slotDefinitions(pricing).map((def) => {
            const existingBooking = bookings.find(b => b.date === selectedDate && Number(b.slotNumber) === Number(def.slotNumber) && ACTIVE_STATUSES.includes(b.paymentStatus));
            const isPassed = isPastDate || (isToday && nowMins >= timeToMinutes(def.startTime));

            let slotStatus = 'available';
            if (!known) slotStatus = 'checking'; // never offer a slot as free before the bookings are known
            else if (existingBooking) slotStatus = existingBooking.paymentStatus === 'pending_payment' ? 'on_hold' : 'booked';
            else if (closedByAdmin) slotStatus = 'booked';
            else if (isPassed) slotStatus = 'time_passed';
            return {
                id: `slot-${selectedDate}-${def.slotNumber}`,
                slotNumber: def.slotNumber,
                startTime: def.startTime,
                displayTime: def.displayTime,
                period: def.period,
                price: Number(isWeekendSelected ? def.weekendPrice : def.weekdayPrice) || 0,
                actualPrice: actualPriceOf(def, isWeekendSelected), // 0 when there is no offer on this slot
                status: slotStatus,
                bookedTeam: existingBooking?.teamName
            };
        });
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [selectedDate, todayStr, isWeekendSelected, pricing, bookings, status, clockTick]);

    const filteredSlots = useMemo(() => (selectedPeriod === 'all' ? slots : slots.filter(s => s.period === selectedPeriod)), [slots, selectedPeriod]);
    const availableCount = slots.filter(s => s.status === 'available').length;
    const summary = status === 'ready' ? (availableCount === 0 ? 'no free slots' : `${availableCount} free`) : status === 'loading' ? 'checking…' : 'not loaded';

    const handleSlotClick = (slot) => {
        if (currentUser && ['admin', 'staff', 'investor'].includes(currentUser.role)) {
            showNotice('info', `${currentUser.role === 'investor' ? 'Investors' : 'Admins'} cannot book online from this account. Admins add bookings from the Schedule tab instead.`);
            return;
        }
        setSelectedSlotForBooking(slot);
    };

    return (<section id="booking-section" className="scroll-mt-28 py-8 md:py-12">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">

        {/* 1. The date */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 space-y-4">
            <div>
              <div className="flex items-baseline justify-between gap-3 mb-3">
                <h2 className="text-xl font-bold text-white">1. Pick a date</h2>
                <span className="text-sm text-slate-300">{isWeekendSelected ? `Weekend rate (${weekendLabel})` : 'Weekday rate'}</span>
              </div>

              <div className="no-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4 sm:mx-0 sm:grid sm:grid-cols-7 sm:overflow-visible sm:px-0">
                {next7Days.map((d, i) => {
                    const isSelected = selectedDate === d.iso;
                    return (<button key={d.iso} type="button" disabled={d.disabled} onClick={() => selectDate(d.iso)} aria-pressed={isSelected} className={`flex min-w-[68px] shrink-0 flex-col items-center rounded-2xl border px-2 py-3 transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed ${isSelected
                        ? 'border-emerald-400 bg-emerald-500 text-slate-950'
                        : 'border-white/10 bg-white/[0.03] text-slate-200 hover:border-white/25'}`}>
                      <span className="text-[13px] font-semibold">{i === 0 ? 'Today' : d.dayName}</span>
                      <span className="text-xl font-bold leading-tight">{d.dayNum}</span>
                      <span className="text-[13px]">{d.monthName}</span>
                    </button>);
                })}
              </div>
            </div>

            {/* Any other date (kept inside the booking window) */}
            <div className="flex gap-2">
              <div className="relative flex-1">
                <Calendar className="w-4 h-4 text-emerald-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"/>
                <input type="date" aria-label="Match date" value={selectedDate} min={todayStr} max={maxDateStr} onChange={e => selectDate(e.target.value)} className="w-full min-h-12 pl-10 pr-4 rounded-xl bg-slate-900 border border-white/10 text-white text-base md:text-sm font-semibold focus:outline-none focus:border-emerald-500"/>
              </div>
              <button type="button" onClick={() => setShowMonth(v => !v)} aria-expanded={showMonth} aria-controls="booking-month" className="lg:hidden min-h-12 px-4 rounded-xl bg-white/5 text-slate-200 text-sm font-semibold border border-white/10 cursor-pointer">
                {showMonth ? 'Hide month' : 'Month'}
              </button>
              <button type="button" onClick={() => selectDate(todayStr)} className="hidden sm:block min-h-12 px-4 rounded-xl bg-white/5 hover:bg-white/10 text-slate-200 text-sm font-semibold border border-white/10 transition-colors cursor-pointer">
                Today
              </button>
            </div>
            <p className="text-sm text-slate-400">
              Bookings are open until {formatIsoDate(maxDateStr)}.
            </p>
          </div>

          {/* Month calendar: how busy each day is */}
          <div id="booking-month" className={`${showMonth ? '' : 'hidden'} lg:block p-4 rounded-2xl bg-slate-900/80 border border-white/10`}>
            <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-2 mb-3">
              <div className="flex items-center gap-1">
                <button type="button" onClick={() => shiftMonth(-1)} disabled={!canGoPrev} aria-label="Previous month" className="p-2.5 rounded-lg text-slate-300 hover:bg-white/10 disabled:opacity-30 disabled:cursor-not-allowed cursor-pointer">
                  <ChevronLeft className="w-4 h-4"/>
                </button>
                <span className="text-sm font-bold text-white min-w-[120px] text-center">
                  {new Date(calendarMonth.year, calendarMonth.month, 1).toLocaleDateString('en-US', { month: 'long', year: 'numeric' })}
                </span>
                <button type="button" onClick={() => shiftMonth(1)} disabled={!canGoNext} aria-label="Next month" className="p-2.5 rounded-lg text-slate-300 hover:bg-white/10 disabled:opacity-30 disabled:cursor-not-allowed cursor-pointer">
                  <ChevronRight className="w-4 h-4"/>
                </button>
              </div>
              <div className="flex items-center gap-3 text-xs text-slate-300">
                {[['bg-emerald-400', 'Many free'], ['bg-amber-400', 'Few'], ['bg-rose-500', 'Full']].map(([dot, label]) => (<span key={label} className="inline-flex items-center gap-1.5"><span className={`w-2 h-2 rounded-full ${dot}`}/>{label}</span>))}
              </div>
            </div>

            <div className="grid grid-cols-7 gap-1 text-center text-xs font-semibold text-slate-400 mb-1" aria-hidden="true">
              <span>S</span><span>M</span><span>T</span><span>W</span><span>T</span><span>F</span><span>S</span>
            </div>

            <div className="grid grid-cols-7 gap-1 text-center">
              {Array.from({ length: daysInMonthGrid.firstDayIndex }).map((_, idx) => (<div key={`empty-${idx}`}/>))}
              {daysInMonthGrid.days.map(d => {
                  const isSelected = selectedDate === d.iso;
                  const dotColor = d.statusColor === 'many' ? 'bg-emerald-400' : d.statusColor === 'few' ? 'bg-amber-400' : 'bg-rose-500';
                  return (<button key={d.iso} type="button" disabled={d.disabled} onClick={() => selectDate(d.iso)} aria-pressed={isSelected} aria-label={`${formatIsoDate(d.iso)}${d.disabled ? '' : d.freeSlots === 0 ? ', full' : `, ${d.freeSlots} free`}`} className={`h-11 lg:h-9 rounded-lg flex flex-col items-center justify-center transition-colors cursor-pointer disabled:opacity-25 disabled:cursor-not-allowed ${isSelected
                      ? 'bg-emerald-500 text-slate-950 font-bold'
                      : 'text-slate-200 hover:bg-white/10'}`}>
                    <span className="text-[13px] leading-none">{d.dayNum}</span>
                    {!d.disabled && <span className={`w-1.5 h-1.5 rounded-full ${isSelected ? 'bg-slate-950' : dotColor} mt-1`}></span>}
                  </button>);
              })}
            </div>
          </div>
        </div>

        {/* 2. The slot */}
        <div>
          <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1">
            <h2 className="text-xl font-bold text-white">2. Pick a time</h2>
            <div className="flex items-center gap-1 text-[15px] text-slate-300">
              <span role="status">{formatIsoDate(selectedDate)}: <strong className="text-white">{summary}</strong></span>
              <button type="button" onClick={doRefresh} disabled={isRefreshing} aria-label="Check for changes now" title="Updates by itself every minute" className="flex h-11 w-11 items-center justify-center rounded-xl text-slate-300 hover:bg-white/10 hover:text-white cursor-pointer disabled:opacity-50">
                <RefreshCw className={`w-4 h-4 ${isRefreshing ? 'animate-spin' : ''}`}/>
              </button>
            </div>
          </div>

          {status === 'failed' ? (
            <div role="alert" className="mt-3 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-amber-400/40 bg-amber-500/10 p-4 text-[15px] text-amber-100">
              <p>We could not load the free slots. Try again, or call {siteSettings.phone}.</p>
              <button type="button" onClick={doRefresh} disabled={isRefreshing} className="min-h-11 rounded-xl border border-amber-300/50 px-4 font-semibold text-white hover:bg-white/10 cursor-pointer disabled:opacity-60">{isRefreshing ? 'Trying…' : 'Try again'}</button>
            </div>
          ) : null}

          <div className="no-scrollbar -mx-4 mt-3 flex gap-2 overflow-x-auto px-4 sm:mx-0 sm:px-0" role="group" aria-label="Time of day">
            {[
                { id: 'all', label: 'All day' },
                ...SLOT_SECTIONS.map(s => ({ id: s.key, label: s.label }))
            ].map(tab => (<button key={tab.id} type="button" aria-pressed={selectedPeriod === tab.id} onClick={() => setSelectedPeriod(tab.id)} className={`min-h-11 shrink-0 rounded-xl border px-4 text-sm font-semibold transition-colors cursor-pointer ${selectedPeriod === tab.id
                ? 'border-emerald-400 bg-emerald-500/15 text-emerald-200'
                : 'border-white/10 text-slate-300 hover:text-white'}`}>
                {tab.label}
              </button>))}
          </div>

          <ul className="mt-4 grid grid-cols-1 gap-2.5 md:grid-cols-3 md:gap-4 lg:grid-cols-4">
            {filteredSlots.map(slot => <SlotCard key={slot.id} slot={slot} onBook={handleSlotClick}/>)}
          </ul>
        </div>
      </div>

      {selectedSlotForBooking ? <BookingModal slot={selectedSlotForBooking} selectedDate={selectedDate} onClose={() => setSelectedSlotForBooking(null)}/> : null}
    </section>);
};
