'use client';
import React, { useMemo } from 'react';
import { Check } from 'lucide-react';
import { useArena, todayDhaka } from '../../context/ArenaContext';
import { weekendDaysLabel } from '../../lib/dateUtils';
import { priceListOn } from '../../lib/offer';
import { Container, Eyebrow, SectionTitle, Button } from './ui';
import { DiscountBanner } from '../DiscountBanner';
import { PERIODS, bdt, maxDiscount, periodSummary, periodTiers } from './slots';

/**
 * "Pay for the slot. Nothing else." — one card per section of the day, in playing order, priced from the admin's
 * slot matrix (weekday rate, with the weekend rate underneath).
 *   onBook(period): jump to the slot picker filtered to that period
 */
export function PricingSection({ onBook }) {
    const { pricing } = useArena();
    const summary = useMemo(() => periodSummary({ ...pricing, slotPrices: priceListOn(pricing, todayDhaka()) }), [pricing]);
    const tiers = useMemo(() => periodTiers(pricing), [pricing]);
    const discount = useMemo(() => maxDiscount(pricing), [pricing]);
    const weekendLabel = weekendDaysLabel(pricing.weekendDays);
    const advance = Number(pricing.advanceAmount) > 0 ? Number(pricing.advanceAmount) : 1000;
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
                            <p className="mt-5 inline-flex flex-wrap items-center gap-x-3 gap-y-1 theme-dark rounded-xl bg-ink px-4 py-2.5 text-paper">
                                <span className="font-code text-[12px] uppercase tracking-[0.16em] text-neon">Grand opening launch offer</span>
                                <span className="font-bigs text-[24px] font-bold uppercase leading-none">Up to {bdt(discount)} off</span>
                            </p>
                        ) : null}
                        <DiscountBanner look="ink" className="mt-5" />
                    </div>
                    <p className="max-w-[380px] text-[16px] leading-[1.55] text-ink/70 lg:pb-3">
                        Rates are for the whole pitch, per 90-minute slot — split it between the squad. {bdt(advance)} advance locks any slot; weekend rates apply on {weekendLabel}.
                    </p>
                </div>

                <div className="mt-10 lg:mt-12 grid gap-6 md:grid-cols-2 lg:grid-cols-6">
                    {cards.map((card, i) => {
                        const dark = card.featured;
                        const from = card.weekdayMin !== card.weekdayMax;
                        return (
                            <article key={card.key} className={`flex flex-col rounded-[22px] border p-7 sm:p-8 ${i < 3 ? 'lg:col-span-2' : 'lg:col-span-3'} ${dark ? 'theme-dark border-ink bg-ink text-paper' : 'border-sage bg-white text-ink'}`}>
                                <div className="flex items-center justify-between gap-3">
                                    <h3 className="font-bigs text-[34px] font-bold uppercase leading-none">{card.label}</h3>
                                    {dark ? <span className="rounded-md bg-neon-dim px-2.5 py-1 font-code text-[12px] tracking-[0.04em] text-ink">Prime time</span> : null}
                                </div>
                                <div className={`mt-9 font-code text-[12px] uppercase tracking-[0.16em] ${dark ? 'text-paper/65' : 'text-ink/65'}`}>{card.tier} · {card.range}</div>
                                {card.weekdayMinActual > 0 ? (
                                    <div className={`mt-3 font-code text-[15px] ${dark ? 'text-paper/65' : 'text-ink/65'}`}>
                                        <s>{bdt(card.weekdayMinActual)}</s>
                                        <span className={`ml-2 rounded px-1.5 py-0.5 text-[12px] ${dark ? 'bg-neon/15 text-neon' : 'bg-pitch/10 text-pitch'}`}>Save {bdt(card.weekdayMinActual - card.weekdayMin)}</span>
                                    </div>
                                ) : null}
                                <div className="mt-1 flex flex-wrap items-baseline gap-x-3">
                                    {from ? <span className={`text-[16px] ${dark ? 'text-paper/65' : 'text-ink/65'}`}>from</span> : null}
                                    <span className={`font-bigs text-[60px] sm:text-[72px] font-bold leading-none ${dark ? 'text-neon' : 'text-ink'}`}>{bdt(card.weekdayMin)}</span>
                                    <span className={`text-[16px] ${dark ? 'text-paper/65' : 'text-ink/65'}`}>/ slot</span>
                                </div>
                                <div className={`mt-2 text-[14px] ${dark ? 'text-paper/65' : 'text-ink/65'}`}>
                                    {from ? `Up to ${bdt(card.weekdayMax)} on weekdays · ` : ''}{card.weekendMin === card.weekendMax ? bdt(card.weekendMin) : `${bdt(card.weekendMin)} – ${bdt(card.weekendMax).replace('BDT ', '')}`} on {weekendLabel}
                                </div>
                                <ul className="mt-8 space-y-3.5 text-[16px]">
                                    {[`${card.count} slots of 90 minutes`, ...points[card.key]].map(point => (
                                        <li key={point} className="flex items-start gap-3">
                                            <Check className={`mt-1 h-4 w-4 shrink-0 ${dark ? 'text-neon' : 'text-pitch'}`} strokeWidth={2.4} />
                                            <span>{point}</span>
                                        </li>
                                    ))}
                                </ul>
                                <Button variant={dark ? 'neon' : 'ink'} onClick={() => onBook(card.key)} className="mt-9 w-full">
                                    Book {card.label.toLowerCase()} slot
                                </Button>
                            </article>
                        );
                    })}
                </div>
            </Container>
        </section>
    );
}
