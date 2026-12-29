'use client';
import React, { useEffect, useRef, useState } from 'react';
import { AlertCircle, ArrowRight, Loader2, X } from 'lucide-react';
import { useArena, cleanPhone } from '../context/ArenaContext';
import { afterMidnightNote, formatIsoDate, BD_PHONE_REGEX } from '../lib/dateUtils';
import { advanceOf, bdt, rateFacts } from '../lib/rateCard';

const MATCH_TYPES = [
    ['friendly', 'Friendly match'],
    ['competitive', 'Competitive match'],
    ['practice', 'Training session'],
    ['corporate', 'Corporate or office game']
];

/** Why the payment could not start, and the way out to offer: 'desk' (call or WhatsApp), 'slots' (pick another) or none (just try again). */
function explain(error) {
    const message = String(error || 'The payment could not start. Please try again.');
    if (/not configured|config is invalid|invalid (storeid|merchantid)/i.test(message)) return { offer: 'desk', message: 'Online payment is not working right now. Please book by phone or WhatsApp.' };
    if (/currently paused/i.test(message)) return { offer: 'desk', message };
    if (/another customer|already been reserved|taken a moment ago|could not reserve|already passed|days ahead|currently closed/i.test(message)) return { offer: 'slots', message };
    return { offer: '', message };
}

const inputClass = 'mt-1.5 w-full rounded-xl border border-white/15 bg-slate-900 px-4 py-3 text-base text-white placeholder:text-slate-500 outline-none focus:border-emerald-400 aria-invalid:border-rose-400';
const outlineButton = 'inline-flex min-h-11 items-center rounded-xl border border-white/20 px-4 text-sm font-semibold text-white hover:bg-white/10 cursor-pointer';
const policyLink = 'underline underline-offset-2 hover:text-white';

/** One choice in "Pay now": a radio drawn as a card. */
function PayOption({ checked, onSelect, amount, note }) {
    return (
        <label className={`flex cursor-pointer items-start gap-3 rounded-xl border p-3.5 transition-colors has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-emerald-400 ${checked ? 'border-emerald-400 bg-emerald-500/10' : 'border-white/15 hover:border-white/30'}`}>
            <input type="radio" name="pay-now" checked={checked} onChange={onSelect} className="mt-1 h-4 w-4 shrink-0 accent-emerald-500 outline-none"/>
            <span>
                <span className="block text-base font-bold text-white">{amount}</span>
                <span className="block text-sm text-slate-300">{note}</span>
            </span>
        </label>
    );
}

/**
 * Online checkout for one slot: name, mobile number, then straight to the hosted EPS payment page.
 * Everything else is optional. The amounts here are a preview: the server prices the booking itself, and holds
 * the slot from the moment the payment starts.
 */
export const BookingModal = ({ slot, selectedDate, onClose }) => {
    const { currentUser, isVisitor, pricing, activeBookingAddOns, myTeams, customerSettings, siteSettings, startOnlinePayment, refreshBookings } = useArena();
    const dialogRef = useRef(null);
    const titleRef = useRef(null);
    const nameRef = useRef(null);
    const phoneRef = useRef(null);

    // A signed-in player's details and saved booking defaults fill the form; everything stays editable
    const defaults = !isVisitor && currentUser?.role === 'player' ? customerSettings?.bookingDefaults : null;
    const [name, setName] = useState(isVisitor ? '' : currentUser?.name || '');
    const [phone, setPhone] = useState(isVisitor ? '' : currentUser?.phone || '');
    const [payFull, setPayFull] = useState(defaults?.paymentChoice === 'full_payment');
    const [addOnIds, setAddOnIds] = useState([]);
    const [teamName, setTeamName] = useState(defaults?.teamName || myTeams[0]?.name || '');
    const [matchType, setMatchType] = useState(defaults?.matchType || 'friendly');
    const [notes, setNotes] = useState('');
    const [showMore] = useState(Boolean(teamName)); // a filled-in team name is public, so let the customer see it
    const [fieldErrors, setFieldErrors] = useState({});
    const [failure, setFailure] = useState(null); // { offer, message }
    const [busy, setBusy] = useState(false);

    useEffect(() => {
        const dialog = dialogRef.current;
        if (dialog && !dialog.open) {
            dialog.showModal();
            // Ready to type on a computer. On a phone that would push the keyboard over the form straight away.
            (window.matchMedia('(pointer: fine)').matches ? nameRef : titleRef).current?.focus();
        }
        const { overflow } = document.body.style;
        document.body.style.overflow = 'hidden';
        // Coming back from the payment page with the Back button restores this page as it was left: busy
        const onPageShow = (e) => { if (e.persisted) { setBusy(false); refreshBookings().catch(() => { /* keep the last known grid */ }); } };
        window.addEventListener('pageshow', onPageShow);
        return () => {
            document.body.style.overflow = overflow;
            window.removeEventListener('pageshow', onPageShow);
        };
    }, [refreshBookings]);

    const { holdMinutes, cancellationHours } = rateFacts(pricing);
    const slotPrice = Number(slot.price) || 0;
    const extras = activeBookingAddOns || [];
    const chosen = extras.filter(a => addOnIds.includes(a.id));
    const extrasPrice = chosen.reduce((sum, a) => sum + (Number(a.price) || 0), 0);
    const total = slotPrice + extrasPrice;
    const advance = Math.min(advanceOf(pricing), total);
    const payNow = payFull ? total : advance;
    const midnightNote = afterMidnightNote(selectedDate, slot.startTime);

    const close = () => { if (!busy) dialogRef.current?.close(); };
    const toggleExtra = (id) => setAddOnIds(prev => (prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id]));

    const pay = async (e) => {
        e.preventDefault();
        if (busy) return;
        const mobile = cleanPhone(phone);
        const errors = {
            name: name.trim() ? '' : 'Enter your name.',
            phone: BD_PHONE_REGEX.test(mobile) ? '' : 'Enter an 11-digit mobile number that starts with 01.'
        };
        setFieldErrors(errors);
        if (errors.name || errors.phone) {
            (errors.name ? nameRef : phoneRef).current?.focus();
            return;
        }
        setFailure(null);
        setBusy(true);
        const r = await startOnlinePayment({
            date: selectedDate,
            slotNumber: slot.slotNumber,
            captainName: name.trim(),
            captainPhone: mobile,
            teamName: teamName.trim(),
            matchType,
            addOns: addOnIds,
            paymentType: payFull ? 'full_payment' : 'advance_500',
            notes: notes.trim()
        });
        if (r.ok) {
            window.location.assign(r.gatewayUrl); // stay busy while the browser leaves for the payment page
            return;
        }
        setBusy(false);
        const reason = explain(r.error);
        setFailure(reason);
        if (reason.offer === 'slots') refreshBookings().catch(() => { /* keep the last known grid */ });
    };

    const deskPhone = String(siteSettings?.phone || '').replace(/[^0-9+]/g, '');

    return (
        <dialog
            ref={dialogRef}
            aria-labelledby="checkout-title"
            onClose={onClose}
            onCancel={(e) => { if (busy) e.preventDefault(); }}
            className="m-0 mt-auto w-full max-w-none overflow-hidden rounded-t-3xl border border-white/15 bg-[#0b1016] p-0 text-slate-100 backdrop:bg-black/80 sm:m-auto sm:max-w-lg sm:rounded-3xl"
        >
            <form onSubmit={pay} noValidate className="flex max-h-[94dvh] flex-col">
                <header className="flex items-start justify-between gap-4 border-b border-white/10 px-5 py-4 sm:px-6">
                    <div>
                        <h2 ref={titleRef} tabIndex={-1} id="checkout-title" className="text-xl font-bold text-white outline-none">{slot.displayTime}</h2>
                        <p className="mt-0.5 text-[15px] text-slate-300">{formatIsoDate(selectedDate)}, 90 minutes</p>
                        {midnightNote ? <p className="mt-1 text-sm text-amber-300">{midnightNote}</p> : null}
                    </div>
                    <button type="button" onClick={close} disabled={busy} aria-label="Close" className="-mr-2 flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-slate-300 hover:bg-white/10 hover:text-white cursor-pointer disabled:opacity-40">
                        <X className="h-5 w-5"/>
                    </button>
                </header>

                <div className="flex-1 space-y-6 overflow-y-auto overscroll-contain px-5 py-5 sm:px-6">
                    <div className="space-y-4">
                        <div>
                            <label htmlFor="checkout-name" className="text-sm font-semibold text-slate-200">Your name</label>
                            <input ref={nameRef} id="checkout-name" type="text" autoComplete="name" value={name} onChange={e => setName(e.target.value)} aria-invalid={Boolean(fieldErrors.name)} aria-describedby={fieldErrors.name ? 'checkout-name-error' : undefined} className={inputClass}/>
                            {fieldErrors.name ? <p id="checkout-name-error" className="mt-1.5 text-sm text-rose-300">{fieldErrors.name}</p> : null}
                        </div>
                        <div>
                            <label htmlFor="checkout-phone" className="text-sm font-semibold text-slate-200">Mobile number</label>
                            <input ref={phoneRef} id="checkout-phone" type="tel" inputMode="tel" autoComplete="tel" placeholder="01XXXXXXXXX" value={phone} onChange={e => setPhone(e.target.value)} aria-invalid={Boolean(fieldErrors.phone)} aria-describedby="checkout-phone-hint" className={inputClass}/>
                            <p id="checkout-phone-hint" className={`mt-1.5 text-sm ${fieldErrors.phone ? 'text-rose-300' : 'text-slate-400'}`}>{fieldErrors.phone || 'We text your booking code to this number.'}</p>
                        </div>
                    </div>

                    <fieldset>
                        <legend className="text-sm font-semibold text-slate-200">Pay now</legend>
                        <div className="mt-2 grid gap-2.5 min-[360px]:grid-cols-2">
                            <PayOption checked={!payFull} onSelect={() => setPayFull(false)} amount={bdt(advance)} note={`Advance. ${bdt(total - advance)} at the arena`}/>
                            <PayOption checked={payFull} onSelect={() => setPayFull(true)} amount={bdt(total)} note="In full. Nothing due at the arena"/>
                        </div>
                        <p className="mt-2.5 text-sm leading-relaxed text-slate-400">With bKash, Nagad, Visa or Mastercard. Cancel at least {cancellationHours} hours before kick-off and you get it all back.</p>
                    </fieldset>

                    {extras.length > 0 ? (
                        <fieldset>
                            <legend className="text-sm font-semibold text-slate-200">Extras <span className="font-normal text-slate-400">(optional)</span></legend>
                            <div className="mt-1 divide-y divide-white/10">
                                {extras.map(a => (
                                    <label key={a.id} className="flex min-h-11 cursor-pointer items-center gap-3 py-2 text-[15px] text-slate-200">
                                        <input type="checkbox" checked={addOnIds.includes(a.id)} onChange={() => toggleExtra(a.id)} className="h-5 w-5 shrink-0 accent-emerald-500"/>
                                        <span className="flex-1">{a.name}</span>
                                        <span className="shrink-0 text-slate-300">{bdt(a.price)}</span>
                                    </label>
                                ))}
                            </div>
                        </fieldset>
                    ) : null}

                    <details open={showMore} className="group">
                        <summary className="flex min-h-11 cursor-pointer items-center text-[15px] font-semibold text-emerald-300 underline underline-offset-4 hover:text-emerald-200">Team name, match type or a note (optional)</summary>
                        <div className="space-y-4 pt-3">
                            <div>
                                <label htmlFor="checkout-team" className="text-sm font-semibold text-slate-200">Team name</label>
                                <input id="checkout-team" type="text" list="checkout-my-teams" autoComplete="off" maxLength={60} value={teamName} onChange={e => setTeamName(e.target.value)} aria-describedby="checkout-team-hint" className={inputClass}/>
                                <datalist id="checkout-my-teams">{myTeams.map(t => <option key={t.id} value={t.name}/>)}</datalist>
                                <p id="checkout-team-hint" className="mt-1.5 text-sm text-slate-400">Everyone can see it on the booking calendar. Leave it empty to show “Private booking”.</p>
                            </div>
                            <div>
                                <label htmlFor="checkout-type" className="text-sm font-semibold text-slate-200">Match type</label>
                                <select id="checkout-type" value={matchType} onChange={e => setMatchType(e.target.value)} className={inputClass}>
                                    {MATCH_TYPES.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
                                </select>
                            </div>
                            <div>
                                <label htmlFor="checkout-notes" className="text-sm font-semibold text-slate-200">Note for the arena desk</label>
                                <textarea id="checkout-notes" rows={2} maxLength={300} value={notes} onChange={e => setNotes(e.target.value)} className={`${inputClass} resize-none`}/>
                            </div>
                        </div>
                    </details>
                </div>

                <footer className="border-t border-white/10 px-5 pb-[calc(1rem+env(safe-area-inset-bottom,0px))] pt-4 sm:px-6 sm:pb-5">
                    {failure ? (
                        <div role="alert" className="mb-4 rounded-xl border border-rose-400/40 bg-rose-500/10 p-3.5 text-[15px] leading-relaxed text-rose-100">
                            <p className="flex items-start gap-2.5"><AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-rose-300"/><span>{failure.message}</span></p>
                            {failure.offer === 'desk' ? (
                                <div className="mt-3 flex flex-wrap gap-2">
                                    {siteSettings?.whatsappUrl ? <a href={siteSettings.whatsappUrl} target="_blank" rel="noopener noreferrer" className={outlineButton}>Book on WhatsApp</a> : null}
                                    {deskPhone ? <a href={`tel:${deskPhone}`} className={outlineButton}>Call {siteSettings.phone}</a> : null}
                                </div>
                            ) : null}
                            {failure.offer === 'slots' ? <button type="button" onClick={close} className={`${outlineButton} mt-3`}>Pick another slot</button> : null}
                        </div>
                    ) : null}
                    <div className="mb-3 flex items-baseline justify-between gap-4 text-[15px]">
                        <span className="text-slate-300">Total{extrasPrice > 0 ? ` (slot ${bdt(slotPrice)} + extras ${bdt(extrasPrice)})` : ''}</span>
                        <span className="shrink-0 font-bold text-white">{bdt(total)}</span>
                    </div>
                    <button type="submit" disabled={busy} className="flex min-h-13 w-full items-center justify-center gap-2 rounded-xl bg-emerald-500 px-5 text-base font-bold text-slate-950 transition-colors hover:bg-emerald-400 cursor-pointer disabled:cursor-wait disabled:opacity-80">
                        {busy ? (<><Loader2 className="h-5 w-5 animate-spin"/><span>Opening the payment page…</span></>) : (<><span>Pay {bdt(payNow)} now</span><ArrowRight className="h-5 w-5"/></>)}
                    </button>
                    <p className="mt-3 text-[13px] leading-relaxed text-slate-400">
                        We hold the slot for {holdMinutes} minutes while you pay. By paying you accept the <a href="/terms" target="_blank" rel="noopener" className={policyLink}>terms</a> and the <a href="/refund-policy" target="_blank" rel="noopener" className={policyLink}>refund policy</a>.
                    </p>
                </footer>
            </form>
        </dialog>
    );
};
