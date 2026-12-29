/**
 * Server-only reads of the public data that pages render on the server (visible content, JSON-LD, sitemap).
 *
 * Each read goes through Next's data cache: all pages share one database query every 10 minutes, and while
 * MongoDB cannot be reached the last good answer is kept. A read resolves to `null` only when nothing is known
 * yet, so callers can tell "no products" ([]) from "could not ask" (null) and let the browser load it instead.
 *
 * Every document passes through an allow-list. The settings document also holds the EPS and SMS credentials,
 * and whatever a page hands to a client component is readable by every visitor.
 */
import { cache } from 'react';
import { unstable_cache } from 'next/cache';
import { connectToDatabase } from './mongodb';
import { SLOT_SCHEDULE_VERSION, VENUE_INFO } from '../data/initialData';
import { rateFacts } from './rateCard';
import { Tournament } from '../models/tournament-model';
import { Product } from '../models/product-model';
import { GalleryPhoto } from '../models/gallery-photo-model';
import { Setting } from '../models/setting-model';

const REFRESH_SECONDS = 600;
/** After a failed connection, pages stop waiting for the database for this long (keeps builds and page loads fast). */
const RETRY_AFTER_MS = 30000;
let unreachableUntil = 0;

const skipped = (label, err) => {
    if (process.env.NODE_ENV !== 'production') console.warn(`[seoData] ${label} skipped: ${err?.message || err}`);
};

async function connect() {
    if (Date.now() < unreachableUntil) throw new Error('the database did not answer a moment ago');
    try {
        await connectToDatabase();
    } catch (err) {
        unreachableUntil = Date.now() + RETRY_AFTER_MS;
        throw err;
    }
}

function publicRead(label, read) {
    const stored = unstable_cache(async () => {
        await connect();
        return read();
    }, [`public-${label}`], { revalidate: REFRESH_SECONDS, tags: [`public-${label}`] });
    // cache(): the layout and the page share one read per request
    return cache(async () => {
        try {
            return await stored();
        } catch (err) {
            skipped(label, err);
            return null;
        }
    });
}

/* ------------------------------------------------------------------------------------------------
 * Allow-lists
 * ---------------------------------------------------------------------------------------------- */

const VENUE_KEYS = ['businessName', 'tagline', 'phone', 'phoneFormatted', 'whatsappUrl', 'email', 'address', 'metroStation', 'metroDetails', 'googleMapsUrl', 'facebookUrl', 'instagramUrl', 'website', 'openingHours', 'aboutText'];
const PRICING_KEYS = ['slotPrices', 'advanceAmount', 'holdMinutes', 'bookingWindowDays', 'cancellationHours', 'weekendDays', 'bookingEnabled', 'bookingClosedUntil'];
const SLOT_KEYS = ['slotNumber', 'startTime', 'endTime', 'displayTime', 'period', 'weekdayPrice', 'weekendPrice', 'weekdayActualPrice', 'weekendActualPrice'];
const PRODUCT_KEYS = ['name', 'category', 'price', 'salePrice', 'stock', 'sizes', 'badge', 'description', 'specs', 'inStock', 'featured', 'visible', 'image'];
const PHOTO_KEYS = ['title', 'album', 'caption', 'url', 'videoUrl', 'aspect', 'featured', 'uploadedAt', 'photographer', 'tags'];

/** Copy only the named fields that have a value. */
const pick = (doc, keys) => Object.fromEntries(keys.filter(k => doc?.[k] !== undefined && doc?.[k] !== null).map(k => [k, doc[k]]));
const withId = (doc, fields) => ({ id: String(doc._id), ...fields });

/** The parts of the settings document that the public site shows, in the same shape as GET /api/settings. */
export function publicSettings(doc) {
    if (!doc) return null;
    const pricing = pick(doc, PRICING_KEYS);
    // Slots saved under an older built-in schedule are about to be replaced (see models/setting-model.js)
    const current = (Number(doc.slotScheduleVersion) || 1) >= SLOT_SCHEDULE_VERSION;
    if (current && Array.isArray(pricing.slotPrices)) pricing.slotPrices = pricing.slotPrices.map(s => pick(s, SLOT_KEYS));
    else delete pricing.slotPrices;
    return { settings: pick(doc, VENUE_KEYS), pricing };
}

export const publicProduct = (doc) => withId(doc, pick(doc, PRODUCT_KEYS));
export const publicPhoto = (doc) => withId(doc, pick(doc, PHOTO_KEYS));

/* ------------------------------------------------------------------------------------------------
 * Reads
 * ---------------------------------------------------------------------------------------------- */

/** Venue details, prices and booking rules saved by the admin. */
export const fetchPublicSettings = publicRead('settings', async () => publicSettings(await Setting.findOne().lean()));

/** Phone, email, address and links for server-rendered copy (the built-in ones while nothing is saved). */
export const fetchVenue = async () => ({ ...VENUE_INFO, ...((await fetchPublicSettings())?.settings || {}) });

/** Prices, hours and rules for server-rendered copy (the built-in ones while nothing is saved). */
export const fetchRateFacts = async () => rateFacts((await fetchPublicSettings())?.pricing);

/** Visible shop products (featured first). */
export const fetchPublicProducts = publicRead('products', async () => {
    const docs = await Product.find({ visible: { $ne: false } }).sort({ featured: -1, createdAt: -1 }).limit(60).lean();
    return docs.map(publicProduct);
});

/** Gallery photos and videos (featured first, then newest). */
export const fetchGalleryPhotos = publicRead('gallery', async () => {
    const docs = await GalleryPhoto.find().sort({ featured: -1, createdAt: -1 }).limit(60).lean();
    return docs.map(publicPhoto);
});

/** Tournaments that should be visible to the public (newest first). Used for structured data only. */
export const fetchPublicTournaments = publicRead('tournaments', async () => {
    const docs = await Tournament.find({ status: { $nin: ['archived', 'draft', 'hidden'] } }).sort({ createdAt: -1 }).limit(20).lean();
    return docs.map(({ _id, __v, ...rest }) => ({ id: String(_id), ...rest }));
});

/** Latest updatedAt per collection, used for sitemap <lastmod>. */
export async function fetchLastModified() {
    try {
        await connect();
        const latest = async (Model) => {
            const doc = await Model.findOne().sort({ updatedAt: -1 }).select('updatedAt').lean();
            return doc?.updatedAt ? new Date(doc.updatedAt) : null;
        };
        const [events, products, gallery, settings] = await Promise.all([latest(Tournament), latest(Product), latest(GalleryPhoto), latest(Setting)]);
        return { events, products, gallery, settings };
    } catch (err) {
        skipped('lastModified', err);
        return { events: null, products: null, gallery: null, settings: null };
    }
}
