'use client';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { PageHero } from '../../../components/PageHero';
import { useArena, usePublicList } from '../../../context/ArenaContext';
import { parseVideo, photoAlt, responsiveImage, sizedImage } from '../../../lib/media';
import { clockShort, rateFacts } from '../../../lib/rateCard';
import { Camera, ChevronLeft, ChevronRight, Eye, Layers, Moon, Play, X, Zap } from 'lucide-react';

const roundButton = 'flex h-12 w-12 items-center justify-center rounded-full bg-white/10 text-white transition-colors hover:bg-white/20 cursor-pointer';
const messageLink = 'text-emerald-300 underline underline-offset-4 hover:text-emerald-200';

/** The opened photo or video, or its cover picture when the video link cannot be played. */
function Media({ item }) {
    const video = parseVideo(item.videoUrl);
    const frame = 'mx-auto rounded-2xl border border-white/10 bg-black shadow-2xl';
    if (video?.kind === 'youtube') {
        const shape = item.aspect === 'portrait' || item.aspect === 'tall' ? 'aspect-[9/16] h-[70dvh]' : 'aspect-video w-full max-w-[calc(70dvh*16/9)]';
        return <iframe src={`${video.embedUrl}?autoplay=1&rel=0&playsinline=1`} title={item.title} allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowFullScreen className={`${frame} ${shape}`}/>;
    }
    if (video) return <video src={video.src} poster={sizedImage(item.url, 1600)} controls autoPlay playsInline className={`${frame} max-h-[70dvh] max-w-full`}/>;
    // eslint-disable-next-line @next/next/no-img-element
    return <img {...responsiveImage(item.url, [800, 1200, 2000])} sizes="100vw" alt={photoAlt(item)} className={`${frame} max-h-[70dvh] max-w-full object-contain`}/>;
}

/** Full-screen viewer. A native modal <dialog>: the browser traps the focus, closes on Escape and returns the focus to the tile. */
function Lightbox({ items, index, onIndex, onClose }) {
    const ref = useRef(null);
    const item = items[index];
    const step = (by) => onIndex((index + by + items.length) % items.length);
    const close = () => ref.current?.close();

    useEffect(() => {
        const dialog = ref.current;
        if (dialog && !dialog.open) dialog.showModal();
        const { overflow } = document.body.style;
        document.body.style.overflow = 'hidden';
        return () => { document.body.style.overflow = overflow; };
    }, []);

    return (
        <dialog
            ref={ref}
            aria-label={item.title}
            onClose={onClose}
            onClick={(e) => { if (e.target === e.currentTarget) close(); }}
            onKeyDown={(e) => { if (e.key === 'ArrowLeft') step(-1); else if (e.key === 'ArrowRight') step(1); }}
            className="m-0 h-dvh max-h-none w-screen max-w-none overflow-y-auto bg-black/95 p-4 text-white backdrop:bg-black/80 sm:p-8"
        >
            <div className="mx-auto flex max-w-5xl flex-col gap-4">
                <div className="flex items-center justify-between gap-3">
                    <span className="text-sm text-slate-300">{index + 1} of {items.length}</span>
                    <div className="flex gap-2">
                        {items.length > 1 ? (<>
                            <button type="button" onClick={() => step(-1)} aria-label="Previous" className={roundButton}><ChevronLeft className="h-6 w-6"/></button>
                            <button type="button" onClick={() => step(1)} aria-label="Next" className={roundButton}><ChevronRight className="h-6 w-6"/></button>
                        </>) : null}
                        <button type="button" onClick={close} aria-label="Close" className={roundButton}><X className="h-6 w-6"/></button>
                    </div>
                </div>
                <Media key={item.id || item.url} item={item}/>
                <div className="mx-auto w-full max-w-2xl">
                    {item.album ? <div className="text-xs font-bold uppercase tracking-wider text-emerald-400">{item.album}</div> : null}
                    <h2 className="mt-1 text-xl font-bold">{item.title}</h2>
                    {item.caption ? <p className="mt-1 text-[15px] leading-relaxed text-slate-300">{item.caption}</p> : null}
                </div>
            </div>
        </dialog>
    );
}

/** Photos and videos added by the admin (`photos` is the server's copy, so they are in the first HTML). */
export default function GalleryPage({ photos }) {
    const { siteSettings, pricing } = useArena();
    const { list, status } = usePublicList('galleryPhotos', photos);
    const [album, setAlbum] = useState('All');
    const [openIndex, setOpenIndex] = useState(null);
    const hours = rateFacts(pricing);

    const items = useMemo(() => (list || []).filter(p => p?.url), [list]);
    const albums = useMemo(() => ['All', ...new Set(items.map(p => p.album).filter(Boolean))], [items]);
    const shown = useMemo(() => (album === 'All' ? items : items.filter(p => p.album === album)), [items, album]);

    return (
        <>
            <PageHero
                crumb="Arena Gallery"
                eyebrow="Match Photos & Videos"
                eyebrowIcon={Camera}
                title="Photo Albums &"
                highlight="Pitch Atmosphere"
                description="Matches, tournaments and the floodlit turf beside Uttara Center Metro Station, in photos and videos."
                stats={[
                    { label: 'Lighting', value: '400-Lux Pro LED', icon: Zap },
                    { label: 'Turf Spec', value: '50mm Monofilament', icon: Layers },
                    { label: 'Skyline', value: 'MRT Line-6 View', icon: Eye },
                    { label: 'Hours', value: `${clockShort(hours.opens)} – ${clockShort(hours.closes)}`, icon: Moon }
                ]}
            />

            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
                {albums.length > 2 ? (
                    <div className="flex items-center gap-2 overflow-x-auto pb-2" role="group" aria-label="Albums">
                        {albums.map(a => (
                            <button
                                key={a}
                                type="button"
                                aria-pressed={album === a}
                                onClick={() => setAlbum(a)}
                                className={`min-h-11 px-4 rounded-xl text-sm font-bold whitespace-nowrap transition-colors cursor-pointer ${album === a ? 'bg-emerald-500 text-slate-950' : 'bg-white/5 text-slate-300 hover:bg-white/10 border border-white/10'}`}
                            >
                                {a}
                            </button>
                        ))}
                    </div>
                ) : null}

                {status === 'loading' ? (
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5" role="status" aria-label="Loading photos">
                        {[1, 2, 3, 4, 5, 6].map(n => <div key={n} className="aspect-[4/3] rounded-3xl bg-slate-900/60 animate-pulse border border-white/5"/>)}
                    </div>
                ) : shown.length === 0 ? (
                    <div className="max-w-lg mx-auto rounded-3xl border border-white/10 bg-slate-900/40 px-6 py-16 text-center">
                        <Camera className="mx-auto h-8 w-8 text-emerald-400"/>
                        <h2 className="mt-4 text-xl font-bold text-white">{status === 'failed' ? 'The photos did not load' : 'No photos here yet'}</h2>
                        {status === 'failed' ? (
                            <p className="mt-2 text-base leading-relaxed text-slate-300">Check your connection, then <button type="button" onClick={() => window.location.reload()} className={`${messageLink} cursor-pointer`}>try again</button>.</p>
                        ) : (
                            <p className="mt-2 text-base leading-relaxed text-slate-300">
                                {siteSettings?.facebookUrl ? (<>
                                    See our latest pictures on <a href={siteSettings.facebookUrl} target="_blank" rel="noopener noreferrer" className={messageLink}>Facebook</a>
                                    {siteSettings?.instagramUrl ? <> and <a href={siteSettings.instagramUrl} target="_blank" rel="noopener noreferrer" className={messageLink}>Instagram</a></> : null}.
                                </>) : 'Come and see the turf for yourself in Sector 17, Uttara.'}
                            </p>
                        )}
                    </div>
                ) : (
                    <ul className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
                        {shown.map((item, i) => (
                            <li key={item.id || item.url}>
                                <button type="button" onClick={() => setOpenIndex(i)} className="group relative block aspect-[4/3] w-full overflow-hidden rounded-3xl border border-white/10 bg-slate-900 text-left transition-colors hover:border-emerald-500/40 cursor-pointer">
                                    {/* eslint-disable-next-line @next/next/no-img-element */}
                                    <img {...responsiveImage(item.url)} sizes="(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw" alt={photoAlt(item)} loading={i < 3 ? 'eager' : 'lazy'} decoding="async" className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"/>
                                    {item.videoUrl ? (
                                        <span className="absolute left-1/2 top-[42%] flex h-14 w-14 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full bg-emerald-500 text-slate-950">
                                            <Play className="ml-0.5 h-6 w-6 fill-current" aria-hidden="true"/>
                                            <span className="sr-only">Play video</span>
                                        </span>
                                    ) : null}
                                    <span className="absolute inset-x-0 bottom-0 block bg-gradient-to-t from-black/90 to-transparent p-5 pt-14">
                                        {item.album ? <span className="block text-xs font-bold uppercase tracking-wider text-emerald-400">{item.album}</span> : null}
                                        <span className="mt-0.5 block text-base font-bold text-white">{item.title}</span>
                                        {item.caption ? <span className="mt-1 block text-sm text-slate-300 line-clamp-2">{item.caption}</span> : null}
                                    </span>
                                </button>
                            </li>
                        ))}
                    </ul>
                )}
            </div>

            {openIndex !== null && shown[openIndex] ? <Lightbox items={shown} index={openIndex} onIndex={setOpenIndex} onClose={() => setOpenIndex(null)}/> : null}
        </>
    );
}
