'use client';
import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { ArrowRight, Pencil } from 'lucide-react';
import { countdownParts } from '../../lib/offer';
import { bdt } from './slots';
import { Button } from './ui';

/** "Up to 30% off" -> { upTo: true, figure: '30%', unit: 'off' }; a headline without a figure has no unit. */
export function splitHeadline(headline) {
    const [, upTo, figure, unit] = headline.match(/^(Up to )?(.+?) (off)$/i) || [null, '', headline, ''];
    return { upTo: Boolean(upTo), figure, unit };
}

/** Ticks every second in its own component, so the rest of the hero does not re-render. */
function Countdown({ endsAt }) {
    const [now, setNow] = useState(() => Date.now());
    useEffect(() => {
        const timer = setInterval(() => setNow(Date.now()), 1000);
        return () => clearInterval(timer);
    }, []);
    const left = countdownParts(endsAt - now);
    return (
        <div role="timer" aria-live="off" className="flex gap-1.5">
            {[['days', 'Days'], ['hours', 'Hrs'], ['minutes', 'Min'], ['seconds', 'Sec']].map(([key, label]) => (
                <span key={key} className="w-[46px] rounded-lg bg-ink py-1.5 text-center text-paper">
                    <span className="block font-bigs text-[22px] font-bold leading-none tabular-nums">{String(left[key]).padStart(2, '0')}</span>
                    <span className="mt-1 block text-[11px] leading-none text-paper/75">{label}</span>
                </span>
            ))}
        </div>
    );
}

/**
 * The discount as a glossy match ticket in the hero. Everything on it comes from the admin's discount.
 *   offer: result of offerDetails()      onBook(): open the slot picker on a discounted day
 */
export function OfferCard({ offer, onBook, onViewPricing, canEdit = false, className = '' }) {
    const { upTo, figure, unit } = splitHeadline(offer.headline);
    return (
        <div className={`max-w-[640px] ${className}`}>
            <section aria-label={`${offer.label}: ${offer.headline}`} className="offer-card page-enter relative text-ink">
                <div className="offer-card-face relative flex flex-col overflow-hidden rounded-[22px] sm:flex-row">
                    <div className="flex items-center justify-between gap-4 px-5 pt-5 pb-4 sm:w-[218px] sm:shrink-0 sm:flex-col sm:items-start sm:justify-center sm:p-6">
                        <p className="max-w-[130px] text-[15px] font-bold leading-tight sm:max-w-none">{offer.label}</p>
                        <p className="font-bigs font-extrabold uppercase leading-[0.82]">
                            {upTo ? <span className="mb-1 block text-[18px] leading-none">Up to</span> : null}
                            <span className={unit ? 'text-[64px] sm:text-[88px]' : 'text-[30px] leading-none'}>{figure}</span>
                            {unit ? <span className="ml-2 text-[30px] sm:ml-0 sm:mt-2.5 sm:block sm:text-[40px]">{unit}</span> : null}
                        </p>
                    </div>
                    <div className="offer-card-tear flex flex-1 flex-col gap-4 px-5 pt-4 pb-5 sm:p-6">
                        <div className="flex flex-wrap items-end justify-between gap-x-5 gap-y-3">
                            {offer.from ? (
                                <p>
                                    <span className="block text-[14px] font-semibold">Slots from <s className="font-medium">{bdt(offer.from.was)}</s></span>
                                    <span className="mt-1 block font-bigs text-[38px] font-bold leading-none">{bdt(offer.from.price)}</span>
                                </p>
                            ) : null}
                            {offer.endsAt ? <Countdown endsAt={offer.endsAt} /> : null}
                        </div>
                        <p className="text-[14px] font-medium leading-snug">{offer.detail}</p>
                        <Button variant="ink" onClick={onBook} className="w-full text-[16px]">
                            <span>Book an offer slot</span>
                            <ArrowRight className="h-4 w-4" />
                        </Button>
                    </div>
                    <span className="offer-card-sheen" aria-hidden="true" />
                </div>
            </section>
            <div className="mt-4 flex flex-wrap gap-x-6 gap-y-2 text-[15px] font-semibold text-paper">
                <button type="button" onClick={onViewPricing} className="cursor-pointer py-1 underline underline-offset-4 hover:text-neon">View pricing</button>
                {canEdit ? <Link href="/admin/slot-pricing#discount" className="inline-flex items-center gap-1.5 py-1 underline underline-offset-4 hover:text-neon"><Pencil className="h-3.5 w-3.5" />Edit discount</Link> : null}
            </div>
        </div>
    );
}
