import { buildMetadata, webPageSchema, faqSchema, bookingServiceSchema } from '../../../lib/seo';
import { JsonLd } from '../../../components/JsonLd';
import { bookingFaq } from '../../../data/faq';
import { bdt } from '../../../lib/rateCard';
import { todayDhakaIso } from '../../../lib/dateUtils';
import { fetchPublicSettings, fetchRateFacts } from '../../../lib/seoData';
import BookingClient from './BookingClient';

// Prices and rules follow the admin rate card; refresh every 10 minutes.
export const revalidate = 600;

const title = 'Book a Football Turf Slot Online';
const describe = (f) => `Pick a date up to ${f.windowDays} days ahead, choose a 90-minute football turf slot in Uttara, Dhaka, and pay a ${bdt(f.advance)} advance with bKash, Nagad or card.`;

export async function generateMetadata() {
    return buildMetadata({
        title,
        description: describe(await fetchRateFacts()),
        path: '/booking',
        keywords: ['book turf slot dhaka', 'turf booking uttara online', 'bkash turf booking', 'football ground booking dhaka']
    });
}

export default async function BookingPage() {
    const [saved, facts] = await Promise.all([fetchPublicSettings(), fetchRateFacts()]);
    return (<>
      <JsonLd id="booking" data={[
            webPageSchema({ path: '/booking', title, description: describe(facts), type: 'CheckoutPage', breadcrumbs: [{ name: 'Book a Slot', path: '/booking' }] }),
            bookingServiceSchema(saved?.pricing),
            faqSchema(bookingFaq(facts))
        ]}/>
      <BookingClient today={todayDhakaIso()} />
    </>);
}
