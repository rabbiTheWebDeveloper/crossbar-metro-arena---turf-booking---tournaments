import { buildMetadata, webPageSchema, faqSchema } from '../../../lib/seo';
import { JsonLd } from '../../../components/JsonLd';
import { aboutFaq } from '../../../data/faq';
import { SLOT_COUNT } from '../../../data/initialData';
import { fetchRateFacts } from '../../../lib/seoData';
import AboutClient from './AboutClient';

// The FAQ states prices and hours from the admin settings; refresh every 10 minutes.
export const revalidate = 600;

const title = 'About the Arena, Facilities & Prices';
const description = `Inside Crossbar Metro Arena, Uttara: a 120 x 75 ft 7v7 turf with 400-lux floodlights. See the facilities, all ${SLOT_COUNT} slot prices and answers to common questions.`;

export const metadata = buildMetadata({
    title,
    description,
    path: '/about',
    keywords: ['turf price dhaka', 'football turf rent price uttara', 'crossbar metro arena facilities', 'turf opening hours dhaka']
});

export default async function AboutPage() {
    const facts = await fetchRateFacts();
    return (<>
      <JsonLd id="about" data={[
            webPageSchema({ path: '/about', title, description, type: 'AboutPage', breadcrumbs: [{ name: 'About', path: '/about' }] }),
            faqSchema(aboutFaq(facts))
        ]}/>
      <AboutClient />
    </>);
}
