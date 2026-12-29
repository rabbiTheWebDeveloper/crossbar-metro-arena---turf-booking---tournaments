'use client';
import React from 'react';
import { useArena } from '../../../context/ArenaContext';
import { PageHero } from '../../../components/PageHero';
import { TournamentSection } from '../../../components/TournamentSection';
import { bdt } from '../../../lib/rateCard';
import { Trophy, Calendar, Award, Shield } from 'lucide-react';
export default function EventsPage() {
    const { tournaments, handleRegistrationSuccess } = useArena();
    const totalPrizePool = tournaments.reduce((sum, t) => sum + (Number(t.prizePool) || 0), 0);
    return (<>
      <PageHero crumb="Arena Events" eyebrow="Competitive Football & Corporate Cups" eyebrowIcon={Trophy} title="Tournaments &" highlight="Events" description="Compete in high-stakes 7v7 and 5v5 weekend blitz tournaments under 400-lux stadium floodlights. Register your squad online today." stats={[
            // Only once there is something to count: "0 tournaments, ৳0K+" reads like a broken page
            ...(tournaments.length > 0 ? [{ label: 'Tournaments', value: String(tournaments.length), icon: Trophy }] : []),
            ...(totalPrizePool > 0 ? [{ label: 'Total Prize Pool', value: bdt(totalPrizePool), icon: Award }] : []),
            { label: 'Officiating', value: 'BFF Certified', icon: Shield },
            { label: 'Format', value: '7-a-side & 5-a-side', icon: Calendar }
        ]}/>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <TournamentSection tournaments={tournaments} onRegistrationSuccess={handleRegistrationSuccess} hideHeading/>
      </div>
    </>);
}
