import { buildMetadata, siteConfig, webPageSchema, bookingServiceSchema } from '../../lib/seo';
import { JsonLd } from '../../components/JsonLd';
import { bdt, clockShort } from '../../lib/rateCard';
import { fetchGalleryPhotos, fetchPublicProducts, fetchPublicSettings, fetchRateFacts } from '../../lib/seoData';
import HomeClient from './HomeClient';

// Prices, products and photos follow the admin panel; refresh every 10 minutes.
export const revalidate = 600;

async function describe() {
    const f = await fetchRateFacts();
    return `Book a floodlit 90-minute football turf slot beside Uttara Center Metro Station, Dhaka. ${f.slotCount} slots a day, ${clockShort(f.opens)} to ${clockShort(f.closes)}. Pay ${bdt(f.advance)} to lock yours.`;
}

export async function generateMetadata() {
    return buildMetadata({
        absoluteTitle: siteConfig.defaultTitle,
        description: await describe(),
        path: '/',
        keywords: ['book turf online dhaka', 'turf near uttara metro', 'football turf sector 17 uttara', 'night football turf dhaka']
    });
}

export default async function HomePage() {
    const [description, saved, products, photos] = await Promise.all([describe(), fetchPublicSettings(), fetchPublicProducts(), fetchGalleryPhotos()]);
    return (<>
      <JsonLd id="home" data={[
            webPageSchema({ path: '/', description, type: 'WebPage' }),
            bookingServiceSchema(saved?.pricing)
        ]}/>
      <HomeClient products={products} photos={photos} />
    </>);
}
