'use client';
import React, { useEffect, useState } from 'react';
import { ArrowRight, X } from 'lucide-react';
import { bdt } from './slots';
import { splitHeadline } from './OfferCard';

/**
 * The offer following the visitor down the page, bottom left (the WhatsApp button has the right corner).
 * It comes in once the hero's offer card has scrolled away, and shrinks to a round badge over the slot
 * picker, where the full card would cover slots, or when the visitor minimises it.
 *   offer: result of offerDetails()      onBook(): open the slot picker on a discounted day
 */
export function FloatingOffer({ offer, onBook }) {
    const [heroInView, setHeroInView] = useState(true);
    const [bookInView, setBookInView] = useState(false);
    const [minimised, setMinimised] = useState(false);

    useEffect(() => {
        const watch = (el, set) => {
            if (!el) return null;
            const observer = new IntersectionObserver(([entry]) => set(entry.isIntersecting));
            observer.observe(el);
            return observer;
        };
        const observers = [watch(document.querySelector('.offer-card'), setHeroInView), watch(document.getElementById('book'), setBookInView)];
        return () => observers.forEach(o => o?.disconnect());
    }, []);

    const { upTo, figure, unit } = splitHeadline(offer.headline);
    const small = minimised || bookInView;
    const name = `${offer.label}: ${offer.headline}. Book an offer slot`;

    return (
        <aside
            aria-label="Current offer"
            inert={heroInView}
            className={`fixed bottom-20 left-3 z-30 text-ink transition-[transform,opacity] duration-300 ease-out motion-reduce:transition-none sm:left-4 md:bottom-6 ${heroInView ? '-translate-x-[120%] opacity-0' : 'translate-x-0 opacity-100'}`}
        >
            <div className="offer-card offer-float relative">
                {small ? (
                    <button type="button" onClick={onBook} aria-label={name} className="offer-card-face relative flex h-[60px] w-[60px] cursor-pointer flex-col items-center justify-center overflow-hidden rounded-full font-bigs font-extrabold uppercase">
                        <span className={unit ? 'text-[23px] leading-none' : 'text-[17px] leading-none'}>{unit ? figure : 'Offer'}</span>
                        {unit ? <span className="mt-0.5 text-[13px] leading-none">{unit}</span> : null}
                        <span className="offer-card-sheen" aria-hidden="true" />
                    </button>
                ) : (
                    <>
                        <button type="button" onClick={onBook} aria-label={name} className="offer-card-face relative flex max-w-[calc(100vw-112px)] cursor-pointer items-center gap-3 overflow-hidden rounded-[18px] py-2.5 pl-3.5 pr-9 text-left md:w-[212px] md:flex-col md:items-stretch md:gap-0 md:p-4">
                            <span className="hidden text-[14px] font-bold leading-tight md:block md:pr-7">{offer.label}</span>
                            <span className="font-bigs font-extrabold uppercase leading-none md:mt-2">
                                {upTo ? <span className="block text-[13px]">Up to</span> : null}
                                <span className={unit ? 'text-[32px] md:text-[58px]' : 'text-[18px] md:text-[24px]'}>{figure}</span>
                                {unit ? <span className="ml-1.5 text-[16px] md:text-[26px]">{unit}</span> : null}
                            </span>
                            <span className="md:hidden">
                                <span className="block text-[13px] font-semibold leading-tight">{offer.lastDay ? `Until ${offer.lastDay}` : offer.label}</span>
                                <span className="mt-0.5 block whitespace-nowrap text-[14px] font-bold leading-tight underline underline-offset-2">Book now</span>
                            </span>
                            <span className="hidden md:block">
                                {offer.from ? <span className="mt-2 block text-[14px] font-semibold">From <s className="font-medium">{bdt(offer.from.was)}</s> {bdt(offer.from.price)}</span> : null}
                                {offer.lastDay ? <span className="mt-0.5 block text-[14px] font-medium">Until {offer.lastDay}</span> : null}
                                <span className="mt-3 flex h-11 items-center justify-center gap-2 rounded-xl bg-[#0a120e] text-[15px] font-semibold text-[#f2f5ec]">Book now <ArrowRight className="h-4 w-4" /></span>
                            </span>
                            <span className="offer-card-sheen" aria-hidden="true" />
                        </button>
                        <button type="button" onClick={() => setMinimised(true)} aria-label="Minimise offer" className="absolute right-0 top-0 flex h-9 w-9 cursor-pointer items-center justify-center rounded-full hover:bg-white/30">
                            <X className="h-4 w-4" />
                        </button>
                    </>
                )}
            </div>
        </aside>
    );
}
