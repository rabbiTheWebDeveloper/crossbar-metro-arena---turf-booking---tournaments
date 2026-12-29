import Link from 'next/link';
import { buildMetadata, webPageSchema } from '../../../lib/seo';
import { JsonLd } from '../../../components/JsonLd';
import { PolicyPage } from '../../../components/PolicyPage';
import { bdt } from '../../../lib/rateCard';
import { fetchRateFacts, fetchVenue } from '../../../lib/seoData';

// The advance, booking window, hold time and cancellation window come from the admin booking settings
export const revalidate = 600;

const PATH = '/terms';
const UPDATED = '2026-12-28'; // change this when the wording changes
const title = 'Terms & Conditions';
const description = 'The rules for booking a slot, paying, playing on the turf, entering tournaments and using your account at Crossbar Metro Arena in Uttara.';

export const metadata = buildMetadata({ title, description, path: PATH });

export default async function TermsPage() {
    const [venue, f] = await Promise.all([fetchVenue(), fetchRateFacts()]);
    const sections = [
        {
            id: 'who',
            title: 'Who these terms are for',
            body: (<p>These terms apply when you book a slot, reserve something from the shop, enter a tournament or open an account with {venue.businessName}. By doing any of these, you agree to them.</p>)
        },
        {
            id: 'booking',
            title: 'Booking a slot',
            body: (<ul>
                <li>Each slot is 90 minutes and starts at a fixed time. The whole pitch is yours for that time.</li>
                <li>You can book up to {f.windowDays} days ahead.</li>
                <li>We hold the slot for {f.holdMinutes} minutes while you pay. If the payment is not finished by then, the slot opens up for other teams.</li>
                <li>Your booking is confirmed when the payment goes through. You then get a digital match pass with a booking code.</li>
                <li>Slots after midnight are listed under the evening before. A 12:00 AM slot booked for Friday kicks off late on Friday night, as Saturday begins.</li>
                <li>Please give a mobile number that works. We send your confirmation and a reminder to it.</li>
              </ul>)
        },
        {
            id: 'payment',
            title: 'Prices and payment',
            body: (<ul>
                <li>The price depends on the day and the time. It is for the whole pitch, not per player, and you see it before you pay.</li>
                <li>You can pay the {bdt(f.advance)} advance or the full amount online with bKash, Nagad, Visa or Mastercard. The payment company EPS handles the payment.</li>
                <li>If you pay the advance, the rest is due at the arena desk before kick-off.</li>
                <li>If our prices change later, a booking you have already paid for keeps its price.</li>
              </ul>)
        },
        {
            id: 'match-day',
            title: 'On match day',
            body: (<ul>
                <li>Please arrive 15 minutes before kick-off and show your match pass at the desk.</li>
                <li>Slots run back to back, so a match that starts late still ends at its booked time.</li>
                <li>Wear turf shoes (TF) or boots with rubber studs (AG). Metal and screw-in studs are not allowed on the turf.</li>
              </ul>)
        },
        {
            id: 'cancelling',
            title: 'Cancelling or moving a booking',
            body: (<p>You can cancel until {f.cancellationHours} hours before kick-off. The <Link href="/refund-policy">Refund &amp; Cancellation Policy</Link> explains how to do it and what happens to your money.</p>)
        },
        {
            id: 'tournaments',
            title: 'Tournaments',
            body: (<ul>
                <li>A squad needs at least 5 players and can have up to 12.</li>
                <li>Your team’s place is confirmed after the desk has checked your entry fee.</li>
                <li>Registration closes on the deadline shown for the tournament, or earlier if every place is taken.</li>
              </ul>)
        },
        {
            id: 'shop',
            title: 'Shop reservations',
            body: (<p>Reserving an item online is free. You pay at the arena desk when you collect it, at the price shown when you reserved it.</p>)
        },
        {
            id: 'account',
            title: 'Your account',
            body: (<ul>
                <li>You need a Bangladeshi mobile number. Each number can have one account.</li>
                <li>Keep your password to yourself, and tell us if you think someone else is using your account.</li>
                <li>If you add other players to a team or squad list, check with them first.</li>
                <li>We may close an account that is used for fake bookings or to abuse other players.</li>
              </ul>)
        },
        {
            id: 'changes',
            title: 'Changes to these terms',
            body: (<p>The advance, the booking window, the hold time and the cancellation time on this page always match our booking system. When we change anything else, we update the date at the top.</p>)
        }
    ];

    return (<>
      <JsonLd id="terms" data={webPageSchema({ path: PATH, title, description, breadcrumbs: [{ name: title, path: PATH }] })}/>
      <PolicyPage href={PATH} title="Terms &" highlight="Conditions" updated={UPDATED} venue={venue} sections={sections} intro="The rules for booking a slot, playing on the turf and using this website."/>
    </>);
}
