'use client';
import React, { useMemo } from 'react';
import { Check } from 'lucide-react';
import { useArena } from '../../context/ArenaContext';
import { weekendDaysLabel } from '../../lib/dateUtils';
import { Container, Eyebrow, SectionTitle, Button } from './ui';
import { PERIODS, actualPriceOf, advanceOf, bdt, maxDiscount, periodSummary, periodTiers, rangeShort } from './slots';

const amount = (n) => bdt(n).replace('BDT ', '');

/** One rate on the board: the price, with the regular price struck through above it while an offer is running. */
function Rate({ def, weekend, dark }) {
    const regular = actualPriceOf(def, weekend);
    return (
        <td className="py-2.5 pl-3 text-right align-middle">
            {regular > 0 ? <s className={`block font-code text-[12px] leading-tight ${dark ? 'text-paper/55' : 'text-ink/55'}`}>{amount(regular)}</s> : null}
            <span className={`font-bigs text-[28px] sm:text-[32px] font-bold leading-none ${dark && !weekend ? 'text-neon' : ''}`}>{amount(weekend ? def.weekendPrice : def.weekdayPrice)}</span>
        </td>
    );
}

/**
 * "Pay for the slot. Nothing else." — a rate board: one card per section of the day, in playing order, listing every
 * slot with its weekday and weekend rate. These are the prices the booking grid charges (admin's slot matrix).
 *   onBook(period): jump to the slot picker filtered to that period
 */
export function PricingSection({ onBook }) {
    const { pricing } = useArena();
    const summary = useMemo(() => periodSummary(pricing), [pricing]);
    const tiers = useMemo(() => periodTiers(pricing), [pricing]);
    const discount = useMemo(() => maxDiscount(pricing), [pricing]);
    const weekendLabel = weekendDaysLabel(pricing.weekendDays);
    const windowDays = Number(pricing.bookingWindowDays) > 0 ? Number(pricing.bookingWindowDays) : 60;

    const points = {
        early_morning: ['Cool early kick-offs', 'Good for training sessions'],
        morning_noon: ['Daylight kick-offs through noon', 'Add a referee, bibs or water at checkout'],
        midday: ['Afternoon to sunset kick-offs', 'Add a referee, bibs or water at checkout'],
        evening: ['Full floodlights', `Book up to ${windowDays} days ahead`],
        night: ['Late kick-offs under full floodlights', `Book up to ${windowDays} days ahead`]
    };

    const cards = PERIODS.filter(p => summary[p.key]).map(({ key, label }) => ({ key, label, ...summary[key], tier: tiers[key], featured: tiers[key] === 'Peak' }));

    return (
        <section id="pricing" className="scroll-mt-24 bg-paper text-ink">
            <Container className="py-16 lg:py-[120px]">
                <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
                    <div>
                        <Eyebrow tone="pitch">Pricing</Eyebrow>
                        <SectionTitle className="mt-3">Pay for the slot. Nothing else.</SectionTitle>
                        {discount > 0 ? (
                            <p className="mt-5 inline-flex flex-wrap items-center gap-x-3 gap-y-1 rounded-xl bg-ink px-4 py-2.5 text-paper">
                                <span className="font-code text-[12px] uppercase tracking-[0.16em] text-neon">Grand opening launch offer</span>
                                <span className="font-bigs text-[24px] font-bold uppercase leading-none">Up to {bdt(discount)} off</span>
                            </p>
                        ) : null}
                    </div>
                    <p className="max-w-[380px] text-[16px] leading-[1.55] text-ink/70 lg:pb-3">
                        Rates are in BDT for the whole pitch, per 90-minute slot — split it between the squad. {bdt(advanceOf(pricing))} advance locks any slot; weekend rates apply on {weekendLabel}.
                    </p>
                </div>

                <div className="mt-10 lg:mt-12 grid gap-6 md:grid-cols-2 lg:grid-cols-6">
                    {cards.map((card, i) => {
                        const dark = card.featured;
                        const muted = dark ? 'text-paper/60' : 'text-ink/60';
                        return (
                            <article key={card.key} className={`flex flex-col rounded-[22px] border p-5 sm:p-8 ${i < 3 ? 'lg:col-span-2' : 'lg:col-span-3'} ${dark ? 'border-ink bg-ink text-paper' : 'border-sage bg-white text-ink'}`}>
                                <div className="flex items-center justify-between gap-3">
                                    <h3 className="font-bigs text-[34px] font-bold uppercase leading-none">{card.label}</h3>
                                    {dark ? <span className="shrink-0 rounded-md bg-neon-dim px-2.5 py-1 font-code text-[12px] tracking-[0.04em] text-ink">Prime time</span> : null}
                                </div>
                                <div className={`mt-3 font-code text-[12px] uppercase tracking-[0.12em] ${muted}`}>{card.tier} · {card.range}</div>

                                <table className="mt-7 w-full border-collapse">
                                    <caption className="sr-only">{card.label} slot rates in BDT</caption>
                                    <thead>
                                        <tr className={`font-code text-[12px] ${muted}`}>
                                            <th scope="col" className="pb-2 text-left font-normal">Kick-off</th>
                                            <th scope="col" className="pb-2 pl-3 text-right font-normal">Weekday</th>
                                            <th scope="col" className="pb-2 pl-3 text-right font-normal">{weekendLabel}</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {card.slots.map(def => (
                                            <tr key={def.slotNumber} className={`border-t ${dark ? 'border-hairline' : 'border-sage'}`}>
                                                <th scope="row" className="whitespace-nowrap py-2.5 text-left font-code text-[13px] sm:text-[14px] font-normal">{rangeShort(def.startTime, def.endTime)}</th>
                                                <Rate def={def} dark={dark} />
                                                <Rate def={def} weekend dark={dark} />
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>

                                <ul className={`mt-6 space-y-2.5 text-[15px] ${dark ? 'text-paper/80' : 'text-ink/75'}`}>
                                    {points[card.key].map(point => (
                                        <li key={point} className="flex items-start gap-3">
                                            <Check className={`mt-1 h-4 w-4 shrink-0 ${dark ? 'text-neon' : 'text-pitch'}`} strokeWidth={2.4} />
                                            <span>{point}</span>
                                        </li>
                                    ))}
                                </ul>
                                <div className="mt-auto pt-8">
                                    <Button variant={dark ? 'neon' : 'ink'} onClick={() => onBook(card.key)} className="w-full">
                                        Book {/^[aeiou]/i.test(card.label) ? 'an' : 'a'} {card.label.toLowerCase()} slot
                                    </Button>
                                </div>
                            </article>
                        );
                    })}
                </div>
            </Container>
        </section>
    );
}
