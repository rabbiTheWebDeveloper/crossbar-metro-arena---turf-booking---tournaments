'use client';
import React, { useEffect, useMemo, useState } from 'react';
import { useArena, todayDhaka } from '@/context/ArenaContext';
import { addDaysIso, formatIsoDate, isIsoDate } from '@/lib/dateUtils';
import { CalendarOff, CalendarCheck2, Loader2, Check, Power } from 'lucide-react';

/**
 * Admin control card to toggle public online booking ON (default) or OFF.
 * When OFF, the admin can either close all dates or close slots through a specific date
 * (inclusive) so dates up to that day show as Booked and dates after it remain Open.
 */
export function BookingStatusControl({ compact = false }) {
    const { pricing, handleSaveBookingStatus, can } = useArena();
    const canManage = can('bookings') || can('pricing') || can('settings');

    const todayStr = useMemo(() => todayDhaka(), []);
    const isEnabled = pricing?.bookingEnabled !== false;
    const savedUntil = isIsoDate(pricing?.bookingClosedUntil) ? pricing.bookingClosedUntil : '';

    const [mode, setMode] = useState(() => (savedUntil ? 'until_date' : 'all_dates'));
    const [cutoffDate, setCutoffDate] = useState(() => savedUntil || todayStr);
    const [saving, setSaving] = useState(false);

    useEffect(() => {
        if (savedUntil) {
            setMode('until_date');
            setCutoffDate(savedUntil);
        } else {
            setMode('all_dates');
        }
    }, [savedUntil]);

    if (!canManage) return null;

    const reopenDate = isIsoDate(cutoffDate) ? addDaysIso(cutoffDate, 1) : '';
    const savedReopenDate = savedUntil ? addDaysIso(savedUntil, 1) : '';
    const dateDirty = !isEnabled && mode === 'until_date' && isIsoDate(cutoffDate) && cutoffDate !== savedUntil;

    const handleToggle = async () => {
        if (saving) return;
        setSaving(true);
        if (isEnabled) {
            // Turn OFF: preserve previously configured cutoff date only if it is today or in the future
            const nextUntil = savedUntil && savedUntil >= todayStr ? savedUntil : '';
            await handleSaveBookingStatus({ bookingEnabled: false, bookingClosedUntil: nextUntil });
        } else {
            // Turn ON: reopen all slots immediately
            await handleSaveBookingStatus({ bookingEnabled: true });
        }
        setSaving(false);
    };

    const handleSelectAllDates = async () => {
        if (saving) return;
        setMode('all_dates');
        if (!isEnabled && savedUntil !== '') {
            setSaving(true);
            await handleSaveBookingStatus({ bookingEnabled: false, bookingClosedUntil: '' });
            setSaving(false);
        }
    };

    const handleSelectUntilDate = () => {
        setMode('until_date');
        if (!isIsoDate(cutoffDate) || cutoffDate < todayStr) {
            setCutoffDate(todayStr);
        }
    };

    const handleSaveCutoff = async (e) => {
        e.preventDefault();
        if (saving || !isIsoDate(cutoffDate)) return;
        setSaving(true);
        await handleSaveBookingStatus({ bookingEnabled: false, bookingClosedUntil: cutoffDate });
        setSaving(false);
    };

    const statusBadge = isEnabled
        ? { tone: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30', dot: 'bg-emerald-400', label: 'Booking ON' }
        : savedUntil
            ? { tone: 'bg-amber-500/15 text-amber-300 border-amber-500/30', dot: 'bg-amber-400', label: `OFF through ${formatIsoDate(savedUntil, { day: 'numeric', month: 'short' })}` }
            : { tone: 'bg-rose-500/15 text-rose-300 border-rose-500/30', dot: 'bg-rose-400', label: 'Booking OFF' };

    return (
        <div className={`${compact ? 'p-3.5 sm:p-4 rounded-2xl' : 'p-4 sm:p-5 rounded-3xl'} bg-[#0c131a]/95 border ${isEnabled ? 'border-white/[0.08]' : savedUntil ? 'border-amber-500/35' : 'border-rose-500/35'} shadow-lg shadow-black/20 space-y-3.5 transition-colors`}>
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex items-start gap-3 min-w-0">
                    <div className={`w-10 h-10 rounded-xl border flex items-center justify-center shrink-0 ${isEnabled ? 'bg-emerald-500/10 border-emerald-500/25 text-emerald-400' : savedUntil ? 'bg-amber-500/10 border-amber-500/30 text-amber-400' : 'bg-rose-500/10 border-rose-500/30 text-rose-400'}`}>
                        {isEnabled ? <CalendarCheck2 className="w-5 h-5" /> : <CalendarOff className="w-5 h-5" />}
                    </div>
                    <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                            <h3 className="text-xs sm:text-sm font-bold text-white tracking-wide">
                                Online Booking Status
                            </h3>
                            <span className={`px-2.5 py-0.5 rounded-full text-[11px] font-mono font-bold border inline-flex items-center gap-1.5 ${statusBadge.tone}`}>
                                <span className={`w-1.5 h-1.5 rounded-full ${statusBadge.dot} ${isEnabled ? '' : 'animate-pulse'}`} />
                                <span>{statusBadge.label}</span>
                            </span>
                        </div>
                        <p className="text-[11.5px] text-slate-400 mt-1 leading-relaxed">
                            {isEnabled
                                ? 'Online slot booking is active. Unbooked future slots show as Open for customers.'
                                : savedUntil
                                    ? `Slots from today through ${formatIsoDate(savedUntil, { day: 'numeric', month: 'short', year: 'numeric' })} show as Booked. Slots from ${formatIsoDate(savedReopenDate, { day: 'numeric', month: 'short', year: 'numeric' })} onwards are Open for purchase.`
                                    : 'Online slot booking is paused across all dates. All slots currently show as Booked to customers.'}
                        </p>
                    </div>
                </div>

                {/* Master ON / OFF Switch */}
                <div className="flex items-center gap-3 shrink-0 self-end sm:self-center">
                    <span className={`text-[11px] font-mono font-bold uppercase tracking-wider ${isEnabled ? 'text-emerald-400' : 'text-slate-400'}`}>
                        {saving ? 'Saving…' : isEnabled ? 'ON' : 'OFF'}
                    </span>
                    <button
                        type="button"
                        role="switch"
                        aria-checked={isEnabled}
                        aria-label="Toggle online booking status"
                        disabled={saving}
                        onClick={handleToggle}
                        className={`relative inline-flex h-8 w-16 shrink-0 items-center rounded-full border transition-colors cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed ${isEnabled ? 'bg-lime-400 border-lime-300' : 'bg-slate-800 border-white/15'}`}
                    >
                        <span className={`inline-flex h-6 w-6 items-center justify-center rounded-full shadow-md transition-transform ${isEnabled ? 'translate-x-8.5 bg-slate-950 text-lime-400' : 'translate-x-1 bg-slate-300 text-slate-900'}`}>
                            {saving ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Power className="w-3.5 h-3.5" />}
                        </span>
                    </button>
                </div>
            </div>

            {/* Cutoff Date Configuration (shown while Booking Status is OFF) */}
            {!isEnabled && (
                <div className="pt-3 border-t border-white/[0.07] space-y-3">
                    <div className="flex flex-wrap items-center gap-2 text-xs">
                        <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 mr-1">
                            Close scope:
                        </span>
                        <button
                            type="button"
                            disabled={saving}
                            onClick={handleSelectAllDates}
                            className={`px-3 py-1.5 rounded-xl border font-bold text-xs transition-colors cursor-pointer disabled:opacity-60 ${mode === 'all_dates'
                                ? 'bg-rose-500/20 border-rose-500/40 text-rose-200'
                                : 'bg-[#080d12] border-white/10 text-slate-400 hover:text-white'}`}
                        >
                            All dates closed
                        </button>
                        <button
                            type="button"
                            disabled={saving}
                            onClick={handleSelectUntilDate}
                            className={`px-3 py-1.5 rounded-xl border font-bold text-xs transition-colors cursor-pointer disabled:opacity-60 ${mode === 'until_date'
                                ? 'bg-amber-500/20 border-amber-500/40 text-amber-200'
                                : 'bg-[#080d12] border-white/10 text-slate-400 hover:text-white'}`}
                        >
                            Close until date (open after)
                        </button>
                    </div>

                    {mode === 'until_date' && (
                        <form onSubmit={handleSaveCutoff} className="flex flex-col sm:flex-row sm:items-end gap-3 p-3 rounded-2xl bg-[#080d12] border border-white/[0.06]">
                            <div className="flex-1 min-w-0">
                                <label htmlFor="booking-closed-until-date" className="block text-[11px] font-semibold text-slate-300 mb-1">
                                    Show all slots as Booked through (inclusive)
                                </label>
                                <input
                                    id="booking-closed-until-date"
                                    type="date"
                                    value={cutoffDate}
                                    min={todayStr}
                                    onChange={e => setCutoffDate(e.target.value)}
                                    required
                                    className="w-full sm:max-w-[220px] bg-[#0c131a] border border-white/15 focus:border-amber-400 rounded-xl px-3 py-2 text-xs text-white font-mono outline-none [color-scheme:dark]"
                                />
                            </div>
                            <div className="flex-1 text-[11px] text-slate-400 leading-relaxed">
                                {isIsoDate(cutoffDate) ? (
                                    <>
                                        <div>
                                            <span className="text-amber-300 font-semibold">Booked:</span> Today – {formatIsoDate(cutoffDate, { day: 'numeric', month: 'short', year: 'numeric' })}
                                        </div>
                                        <div>
                                            <span className="text-emerald-300 font-semibold">Open for purchase:</span> {formatIsoDate(reopenDate, { day: 'numeric', month: 'short', year: 'numeric' })} onwards
                                        </div>
                                    </>
                                ) : (
                                    <span>Select a date to reopen bookings after.</span>
                                )}
                            </div>
                            <button
                                type="submit"
                                disabled={saving || !isIsoDate(cutoffDate) || (!dateDirty && savedUntil === cutoffDate)}
                                className="px-4 py-2 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-black text-xs uppercase tracking-wider inline-flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed transition-colors shrink-0"
                            >
                                {saving ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Check className="w-3.5 h-3.5" />}
                                <span>{savedUntil === cutoffDate ? 'Saved' : 'Apply date'}</span>
                            </button>
                        </form>
                    )}
                </div>
            )}
        </div>
    );
}
export default BookingStatusControl;
