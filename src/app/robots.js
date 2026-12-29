import { siteConfig } from '../lib/seo';

/**
 * /robots.txt
 * Private portals and APIs are disallowed. Auth pages are crawlable but carry noindex (so Google
 * can see the directive), which is the recommended way to keep them out of the index.
 *
 * /_next/ must stay crawlable: it holds the site's CSS and JavaScript, and Google cannot render a page without them.
 * The read-only endpoints below fill the public pages (results, fixtures, tournaments…) in the browser. Without them
 * Google sees those pages empty. They answer with X-Robots-Tag: noindex, so they never show up as results themselves.
 * The "$" keeps each rule to that exact path: /api/settings/payment and the rest stay closed.
 */
const PRIVATE = ['/admin', '/admin/', '/investor', '/investor/', '/customer', '/customer/', '/player', '/player/', '/api/', '/logout'];
const PAGE_DATA = ['settings', 'booking-addons', 'bookings', 'events', 'products', 'gallery', 'match-results', 'teams', 'challenges'].map(name => `/api/${name}$`);

export default function robots() {
    return {
        rules: [
            { userAgent: '*', allow: ['/', '/opengraph-image', '/brand/', ...PAGE_DATA], disallow: PRIVATE },
            // Google's image bot may index the brand and gallery imagery
            { userAgent: 'Googlebot-Image', allow: ['/brand/', '/opengraph-image'], disallow: PRIVATE }
        ],
        sitemap: `${siteConfig.url}/sitemap.xml`,
        host: siteConfig.url
    };
}
