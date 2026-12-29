import { buildMetadata, webPageSchema, productSchema, itemListSchema } from '../../../lib/seo';
import { JsonLd } from '../../../components/JsonLd';
import { fetchPublicProducts } from '../../../lib/seoData';
import ShopClient from './ShopClient';

// The catalogue and its structured data follow the admin panel; refresh every 10 minutes.
export const revalidate = 600;

const title = 'Football Gear Shop in Uttara';
const description = 'Reserve match balls, shin guards, grip socks and turf shoes online, then pick up and pay at the counter at Crossbar Metro Arena, Uttara, Dhaka.';

export const metadata = buildMetadata({
    title,
    description,
    path: '/shop',
    keywords: ['football gear shop uttara', 'buy football dhaka', 'shin guards dhaka', 'grip socks bangladesh']
});

export default async function ShopPage() {
    const products = await fetchPublicProducts();
    const items = (products || []).map(productSchema).filter(Boolean);
    return (<>
      <JsonLd id="shop" data={[
            webPageSchema({ path: '/shop', title, description, type: 'CollectionPage', breadcrumbs: [{ name: 'Arena Shop', path: '/shop' }] }),
            items.length ? itemListSchema('Crossbar Metro Arena shop', items, '/shop') : null
        ]}/>
      <ShopClient products={products} />
    </>);
}
