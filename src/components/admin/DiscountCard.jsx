'use client';
import React from 'react';
import { Percent } from 'lucide-react';
import { discountAmount, discountRule, discountSummary } from '@/lib/pricing';
import { todayDhaka } from '@/context/ArenaContext';

const INPUT = 'w-full bg-[#080d12] border border-white/10 rounded-xl px-3 py-2 text-white font-mono text-xs [color-scheme:dark]';
const LABEL = 'block text-slate-300 font-semibold mb-1';
const taka = (n) => `৳${Number(n || 0).toLocaleString()}`;

const TypeSelect = ({ value, onChange, label, className = INPUT }) => (
    <select value={value} onChange={e => onChange(e.target.value)} aria-label={label} className={className}>
        <option value="percent">% off</option>
        <option value="flat">৳ off</option>
    </select>
);

const PriceChange = ({ price, rule }) => {
    const off = discountAmount(Number(price) || 0, rule);
    if (!off) return <span className="text-slate-400">{taka(price)}</span>;
    return <span><s className="mr-1.5 text-slate-500">{taka(price)}</s><span className="font-bold text-lime-300">{taka(price - off)}</span></span>;
};

/**
 * Discount editor on the Slot Pricing page. Controlled: the page owns `discount` and saves it with the prices.
 *   slotPrices: the (possibly unsaved) price list, so the preview matches what will be saved
 */
export function DiscountCard({ discount, onChange, slotPrices }) {
    const set = (patch) => onChange({ ...discount, ...patch });
    const slotRule = (n) => discount.slots.find(s => Number(s.slotNumber) === Number(n)) || { slotNumber: n, type: 'percent', value: '' };
    const setSlot = (n, patch) => set({
        slots: [...discount.slots.filter(s => Number(s.slotNumber) !== Number(n)), { ...slotRule(n), ...patch }]
    });
    const bySlot = discount.mode === 'slot';
    const today = todayDhaka();
    const expired = discount.enabled && discount.endDate && discount.endDate < today;
    const summary = discountSummary({ discount, slotPrices }, today);

    return (
        <div id="discount" className="scroll-mt-24 p-5 rounded-3xl bg-[#0c131a] border border-lime-400/20 space-y-4 text-xs">
            <div className="flex items-start justify-between gap-4">
                <div>
                    <h3 className="font-bold text-white uppercase tracking-wider flex items-center gap-2">
                        <Percent className="w-4 h-4 text-lime-400" />
                        <span>Discount</span>
                    </h3>
                    <p className="text-slate-400 mt-1">Comes off the offer price on the website, at checkout and at the desk. Existing bookings keep their price.</p>
                </div>
                <label className="flex items-center gap-2 shrink-0 cursor-pointer font-semibold text-slate-200">
                    <span>{discount.enabled ? 'On' : 'Off'}</span>
                    <input type="checkbox" checked={discount.enabled} onChange={e => set({ enabled: e.target.checked })} aria-label="Discount on" className="w-4 h-4 accent-lime-400 cursor-pointer" />
                </label>
            </div>

            <div className="grid grid-cols-2 gap-2 sm:max-w-md" role="group" aria-label="Discount applies to">
                {[['common', 'Common discount', 'One discount for every slot'], ['slot', 'Slot-wise discount', 'A different discount per slot']].map(([mode, title, hint]) => (
                    <button key={mode} type="button" aria-pressed={discount.mode === mode} onClick={() => set({ mode })} className={`p-3 rounded-2xl border text-left cursor-pointer transition-colors ${discount.mode === mode ? 'bg-lime-400/15 border-lime-400/40 text-lime-300' : 'bg-white/5 border-white/10 text-slate-300 hover:text-white'}`}>
                        <span className="block font-bold">{title}</span>
                        <span className="block text-[11px] text-slate-400 mt-0.5">{hint}</span>
                    </button>
                ))}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                <label>
                    <span className={LABEL}>Name shown to customers</span>
                    <input type="text" maxLength={40} value={discount.label} placeholder="Discount" onChange={e => set({ label: e.target.value })} className={INPUT} />
                </label>
                {!bySlot && (
                    <div>
                        <span className={LABEL}>Discount</span>
                        <div className="flex gap-2">
                            <input type="number" min={0} step="any" value={discount.value} onChange={e => set({ value: e.target.value })} aria-label="Discount value" className={INPUT} />
                            <TypeSelect value={discount.type} onChange={type => set({ type })} label="Discount type" />
                        </div>
                    </div>
                )}
                <label>
                    <span className={LABEL}>From match date</span>
                    <input type="date" value={discount.startDate} onChange={e => set({ startDate: e.target.value })} className={INPUT} />
                </label>
                <label>
                    <span className={LABEL}>To match date (included)</span>
                    <input type="date" value={discount.endDate} min={discount.startDate || undefined} onChange={e => set({ endDate: e.target.value })} className={INPUT} />
                </label>
                {!bySlot && (<>
                    <label>
                        <span className={LABEL}>Kick-off from</span>
                        <input type="time" value={discount.startTime} onChange={e => set({ startTime: e.target.value })} className={INPUT} />
                    </label>
                    <label>
                        <span className={LABEL}>Kick-off before</span>
                        <input type="time" value={discount.endTime} onChange={e => set({ endTime: e.target.value })} className={INPUT} />
                    </label>
                </>)}
            </div>
            <p className="text-[11px] text-slate-400">
                Dates are the day of the match, not the day of booking. Leave a date{bySlot ? '' : ' or time'} empty for no limit.
            </p>

            <div className="overflow-x-auto rounded-2xl border border-white/5">
                <table className="w-full text-left">
                    <thead className="text-[11px] text-slate-400 uppercase bg-[#080d12]">
                        <tr>
                            <th className="py-2.5 px-3">Slot</th>
                            {bySlot && <th className="py-2.5 px-3">Discount</th>}
                            <th className="py-2.5 px-3">Weekday price</th>
                            <th className="py-2.5 px-3">Weekend price</th>
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-white/5 font-mono">
                        {slotPrices.map(def => {
                            // previewed even while switched off, so it can be checked before going live
                            const rule = discountRule({ ...discount, enabled: true }, def);
                            const own = slotRule(def.slotNumber);
                            return (
                                <tr key={def.slotNumber}>
                                    <td className="py-2 px-3 whitespace-nowrap text-white">{def.displayTime}</td>
                                    {bySlot && (
                                        <td className="py-2 px-3">
                                            <div className="flex gap-2 w-44">
                                                <input type="number" min={0} step="any" placeholder="0" value={own.value} onChange={e => setSlot(def.slotNumber, { value: e.target.value })} aria-label={`Slot ${def.slotNumber} discount`} className={INPUT} />
                                                <TypeSelect value={own.type} onChange={type => setSlot(def.slotNumber, { type })} label={`Slot ${def.slotNumber} discount type`} />
                                            </div>
                                        </td>
                                    )}
                                    <td className="py-2 px-3 whitespace-nowrap"><PriceChange price={def.weekdayPrice} rule={rule} /></td>
                                    <td className="py-2 px-3 whitespace-nowrap"><PriceChange price={def.weekendPrice} rule={rule} /></td>
                                </tr>
                            );
                        })}
                    </tbody>
                </table>
            </div>

            {expired ? <p className="text-amber-300">This discount has ended. Move the end date to run it again.</p> : null}
            {summary ? <p className="text-lime-300">Customers will see: {summary.label} · {summary.headline} · {summary.detail}</p> : null}
            {!discount.enabled ? <p className="text-slate-400">The discount is off, so customers pay the normal price.</p> : null}
        </div>
    );
}
