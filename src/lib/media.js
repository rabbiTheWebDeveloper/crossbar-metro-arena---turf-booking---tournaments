/**
 * Helpers for the pictures and videos that admins add by link (gallery, shop, match results).
 * Pure functions: usable in server and client components and in tests.
 */

const CLOUDINARY_IMAGE = /^(https:\/\/res\.cloudinary\.com\/[^/]+\/image\/upload\/)(.+)$/i;

/**
 * The same Cloudinary picture, no wider than `width` and in the lightest format the visitor's browser accepts
 * (AVIF, WebP or JPEG). A picture hosted anywhere else comes back unchanged.
 */
export function sizedImage(src, width) {
    const m = CLOUDINARY_IMAGE.exec(src || '');
    return m ? `${m[1]}f_auto,q_auto,c_limit,w_${width}/${m[2]}` : (src || '');
}

/** { src, srcSet } for an <img>, so phones download a small copy. Pair it with a `sizes` attribute. */
export function responsiveImage(src, widths = [480, 800, 1200]) {
    if (!CLOUDINARY_IMAGE.test(src || '')) return { src: src || '' };
    return { src: sizedImage(src, widths[widths.length - 1]), srcSet: widths.map(w => `${sizedImage(src, w)} ${w}w`).join(', ') };
}

/**
 * Turn a pasted video link into something the gallery can play, or null when it cannot.
 *   YouTube (watch, share, Shorts and live links): { kind: 'youtube', embedUrl, poster }
 *   A direct https link to an .mp4 or .webm file:  { kind: 'file', src, poster: '' }
 */
export function parseVideo(link) {
    let url;
    try { url = new URL(String(link || '').trim()); } catch { return null; }
    if (url.protocol !== 'https:') return null;
    const host = url.hostname.toLowerCase().replace(/^(www|m)\./, '');
    let id = '';
    if (host === 'youtu.be') id = url.pathname.split('/')[1] || '';
    else if (host === 'youtube.com' || host === 'youtube-nocookie.com') id = url.searchParams.get('v') || /^\/(?:shorts|embed|live)\/([^/]+)/.exec(url.pathname)?.[1] || '';
    if (/^[\w-]{11}$/.test(id)) {
        return { kind: 'youtube', embedUrl: `https://www.youtube-nocookie.com/embed/${id}`, poster: `https://i.ytimg.com/vi/${id}/hqdefault.jpg` };
    }
    if (/\.(mp4|webm)$/i.test(url.pathname)) return { kind: 'file', src: url.href, poster: '' };
    return null;
}

/** Alt text for an arena photo: what the admin called it, plus the place unless the title already names it. */
export function photoAlt(photo) {
    const name = String(photo?.title || photo?.caption || '').trim() || 'Football turf';
    return /crossbar/i.test(name) ? name : `${name}, Crossbar Metro Arena, Uttara`;
}
