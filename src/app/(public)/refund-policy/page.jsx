import { buildMetadata, webPageSchema } from '../../../lib/seo';
import { JsonLd } from '../../../components/JsonLd';
import { PolicyPage } from '../../../components/PolicyPage';
import { fetchRateFacts, fetchVenue } from '../../../lib/seoData';

// The cancellation window and hold time come from the admin booking settings (refreshed every 10 minutes)
export const revalidate = 600;

const PATH = '/refund-policy';
const UPDATED = '2026-12-28'; // change this when the wording changes
const title = 'Refund & Cancellation Policy';
const description = 'How to cancel or move a turf booking at Crossbar Metro Arena, when you get your money back, and how refunds are paid.';

export const metadata = buildMetadata({ title, description, path: PATH });

const cell = 'px-4 py-3 align-top';

export default async function RefundPolicyPage() {
    const [venue, f] = await Promise.all([fetchVenue(), fetchRateFacts()]);
    const outcomes = [
        [`You cancel at least ${f.cancellationHours} hours before kick-off`, 'You get back everything you paid.'],
        [`You cancel less than ${f.cancellationHours} hours before kick-off`, 'Online cancellation is closed and a refund is not automatic. Call the arena desk.'],
        ['We have to cancel your slot', 'You get back everything you paid.'],
        [`Your payment arrives after the ${f.holdMinutes}-minute hold has ended, and another team has taken the slot`, 'You get back the full payment.'],
        ['You leave the payment page without paying', 'The slot opens up again. You are not charged.']
    ];

    const sections = [
        {
            id: 'summary',
            title: 'What happens to your money',
            body: (<div className="overflow-hidden rounded-2xl border border-white/10">
                <table className="w-full text-left text-[15px] leading-relaxed">
                  <thead className="bg-white/[0.04] text-sm text-white">
                    <tr>
                      <th scope="col" className={`${cell} font-semibold`}>If…</th>
                      <th scope="col" className={`${cell} font-semibold`}>Then…</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/5">
                    {outcomes.map(([when, then]) => (<tr key={when}>
                        <th scope="row" className={`${cell} w-1/2 font-normal`}>{when}</th>
                        <td className={`${cell} text-white`}>{then}</td>
                      </tr>))}
                  </tbody>
                </table>
              </div>)
        },
        {
            id: 'cancel',
            title: 'How to cancel',
            body: (<>
                <ul>
                  <li><strong>With an account:</strong> sign in, open the Customer Panel and choose Cancel Slot on the booking.</li>
                  <li><strong>Booked as a guest:</strong> call or WhatsApp the arena desk. Have your booking code and the mobile number you booked with ready.</li>
                </ul>
                <p>The {f.cancellationHours} hours count back from the actual kick-off time. A slot that starts after midnight is listed under the evening before, but it still counts from its real start.</p>
              </>)
        },
        {
            id: 'move',
            title: 'Moving a booking to another time',
            body: (<p>The arena desk can move your booking to any slot that is free. Call or WhatsApp with your booking code. The price of the new slot applies, and what you have already paid counts towards it.</p>)
        },
        {
            id: 'payment',
            title: 'How refunds are paid',
            body: (<>
                <p>Our staff send refunds to a bKash, Nagad or Rocket number. If you paid by card, tell the desk which of these to use.</p>
                <p>Refunds are sent by hand, so the money does not arrive straight away. If you want to know where yours is, call the desk with your booking code.</p>
              </>)
        },
        {
            id: 'shop',
            title: 'Shop reservations',
            body: (<p>You pay for shop items at the desk when you collect them, so there is nothing to refund if you change your mind. Please tell us if you no longer want an item, so that someone else can have it.</p>)
        },
        {
            id: 'tournaments',
            title: 'Tournament entry fees',
            body: (<p>Each tournament has its own entry fee and registration deadline. Ask the arena desk what happens if your team withdraws before you pay the fee.</p>)
        }
    ];

    return (<>
      <JsonLd id="refund-policy" data={webPageSchema({ path: PATH, title, description, breadcrumbs: [{ name: title, path: PATH }] })}/>
      <PolicyPage href={PATH} title="Refund & Cancellation" highlight="Policy" updated={UPDATED} venue={venue} sections={sections} intro="When you can cancel a booking, what you get back, and how to ask for it."/>
    </>);
}
