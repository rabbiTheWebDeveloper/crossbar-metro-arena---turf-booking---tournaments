'use client';
import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { useArena } from '../../context/ArenaContext';
import { addDaysIso } from '../../lib/dateUtils';
import { offerDetails } from '../../lib/offer';
import { homeFontVariables } from '../../components/home/fonts';
import { scrollToId } from '../../components/home/ui';
import { useAvailability } from '../../components/home/slots';
import { HomeHeader } from '../../components/home/HomeHeader';
import { HeroSection } from '../../components/home/HeroSection';
import { FloatingOffer } from '../../components/home/FloatingOffer';
import { SlotPicker } from '../../components/home/SlotPicker';
import { PricingSection } from '../../components/home/PricingSection';
import { FacilitiesSection, StepsSection } from '../../components/home/ArenaSections';
import { GallerySection, MatchdaySection, ShopStrip } from '../../components/home/CommunitySections';
import { LocationSection, FaqSection, CtaBand, HomeFooter } from '../../components/home/InfoSections';

/**
 * Public home page ("Home — Desktop 1440" design).
 *
 * Section order: header · hero + find-a-slot · live slot picker and checkout · pricing ·
 * facilities · how booking works · gallery and tournaments · match day · shop · location ·
 * FAQ · call to action · footer. The shared Navbar and Footer step aside on this route
 * (see their `pathname === '/'` checks); everything they offered is in HomeHeader / HomeFooter.
 */
export default function ArenaHomePage() {
    const availability = useAvailability();
    const { today, todaySlots, lastDate, slotsFor } = availability;
    const { pricing } = useArena();

    // Dates and "time passed" depend on the visitor's clock, so they render after mount
    const [ready, setReady] = useState(false);
    useEffect(() => { setReady(true); }, []);

    const [date, setDate] = useState(today);
    const [period, setPeriod] = useState('all');

    /** Jump to the slot picker, optionally on another date and/or part of the day. */
    const goBook = useCallback((nextDate, nextPeriod) => {
        if (nextDate) setDate(nextDate);
        if (nextPeriod) setPeriod(nextPeriod);
        scrollToId('book');
    }, []);

    const offer = useMemo(() => (ready ? offerDetails(pricing, today) : null), [ready, pricing, today]);

    /** Open the slot picker on the first day with a real choice (3+) of discounted free slots, else the first with any. */
    const bookOffer = () => {
        const end = offer.lastDate && offer.lastDate < lastDate ? offer.lastDate : lastDate;
        let anyDay = '';
        for (let day = offer.firstDate; day <= end; day = addDaysIso(day, 1)) {
            const free = slotsFor(day).filter(s => s.status === 'available' && s.discount > 0).length;
            if (free >= 3) { goBook(day, 'all'); return; }
            if (free > 0 && !anyDay) anyDay = day;
        }
        goBook(anyDay || offer.firstDate, 'all');
    };

    const freeToday = todaySlots.filter(s => s.status === 'available').length;
    const eveningFree = todaySlots.filter(s => s.status === 'available' && s.period === 'evening').length;

    return (
        <div className={`home-v2 relative isolate ${homeFontVariables}`}>
            <HomeHeader />

            <HeroSection availability={availability} ready={ready} onCheck={goBook} onViewPricing={() => scrollToId('pricing')} offer={offer} onBookOffer={bookOffer} />
            <SlotPicker availability={availability} ready={ready} date={date} onDateChange={setDate} period={period} onPeriodChange={setPeriod} />
            <PricingSection onBook={(p) => goBook(undefined, p)} />
            <FacilitiesSection />
            <StepsSection />
            <GallerySection />
            <MatchdaySection />
            <ShopStrip />
            <LocationSection />
            <FaqSection />
            <CtaBand freeToday={freeToday} eveningFree={eveningFree} ready={ready} tomorrow={addDaysIso(today, 1)} onBook={(d) => goBook(d, 'all')} />

            <HomeFooter />
            {offer ? <FloatingOffer offer={offer} onBook={bookOffer} /> : null}
        </div>
    );
}
