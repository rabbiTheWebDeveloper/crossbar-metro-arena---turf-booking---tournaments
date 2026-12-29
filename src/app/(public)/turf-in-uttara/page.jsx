import Link from 'next/link';
import { MapPin, Train, Lightbulb, Clock, Ruler, Wallet, Car, Trophy, ShieldCheck, Calendar, Phone } from 'lucide-react';
import { buildMetadata, webPageSchema, faqSchema } from '../../../lib/seo';
import { JsonLd } from '../../../components/JsonLd';
import { PageHero } from '../../../components/PageHero';
import { ArenaFaq } from '../../../components/ArenaFaq';
import { bangla } from '../../../components/banglaFont';
import { banglaFaq, uttaraTurfFaq } from '../../../data/faq';
import { bdt, bnDigits, clock12, clockBn, clockShort } from '../../../lib/rateCard';
import { fetchPublicSettings, fetchRateFacts } from '../../../lib/seoData';
import { VENUE_INFO, COURTS } from '../../../data/initialData';

/**
 * Landing page for "turf in Uttara" / "best turf in Uttara / Dhaka / Bangladesh" searches (English + Bangla).
 * Server component: every word is in the HTML that search engines read. Prices follow the admin rate card.
 */
export const revalidate = 600;

const PATH = '/turf-in-uttara';
const title = 'Best Football Turf in Uttara, Dhaka';
const describe = (f) => `A floodlit 7v7 football turf beside Uttara Center Metro Station, Sector 17. Open ${clockShort(f.opens)} to ${clockShort(f.closes)}, from ${bdt(f.weekday.min)} a slot. Book online with bKash.`;

export const generateMetadata = async () => buildMetadata({
    title,
    description: describe(await fetchRateFacts()),
    path: PATH,
    keywords: [
        'best turf in uttara', 'uttara turf', 'turf in uttara', 'best turf in dhaka', 'best turf in bangladesh',
        'best football turf in dhaka', 'turf near me uttara', 'uttara sector 17 turf', 'turf near uttara metro station',
        'turf booking uttara', 'turf price in uttara', 'night turf uttara', 'futsal uttara',
        'উত্তরা টার্ফ', 'উত্তরায় টার্ফ', 'উত্তরার সেরা টার্ফ', 'ঢাকার সেরা টার্ফ', 'টার্ফ বুকিং', 'ফুটবল টার্ফ উত্তরা'
    ]
});

export default async function TurfInUttaraPage() {
    const [saved, facts] = await Promise.all([fetchPublicSettings(), fetchRateFacts()]);
    const venue = { ...VENUE_INFO, ...(saved?.settings || {}) };
    const { slots, slotCount, weekday, weekend } = facts;
    const hours = `${clock12(facts.opens)} – ${clock12(facts.closes)}`;
    const court = COURTS[0];
    const description = describe(facts);
    const faq = [...uttaraTurfFaq(facts), ...banglaFaq(facts).slice(0, 2)];

    const reasons = [
        { icon: Train, title: 'Beside Uttara Center Metro', text: `Two minutes on foot from ${venue.metroStation || VENUE_INFO.metroStation}. Teams from Mirpur, Agargaon, Farmgate and Motijheel ride MRT Line-6 straight to the pitch and skip Dhaka traffic.` },
        { icon: Lightbulb, title: '400-lux LED floodlights', text: 'High-mast LED lights cover the whole pitch evenly, so night matches play like day with no dark corners or shadows.' },
        { icon: Ruler, title: 'Full 7v7 pitch', text: `${court.dimensions}, ${court.turfType}. Comfortable for ${court.recommendedPlayers}.` },
        { icon: Clock, title: 'Open early to late', text: `${hours}, every day. ${slotCount} fixed 90-minute slots, so every booking has a clear kick-off and finish time.` },
        { icon: Wallet, title: 'Book online in a minute', text: `Pick a date up to ${facts.windowDays} days ahead and pay the ${bdt(facts.advance)} advance or the full amount with bKash, Nagad or card. Your digital match pass arrives instantly.` },
        { icon: Car, title: 'Parking & changing rooms', text: 'Free guarded parking for cars and bikes, changing rooms, restrooms, covered dugouts and an in-house shop for balls and gear.' },
        { icon: Trophy, title: 'Tournaments & results', text: 'Regular 7v7 and 5v5 cups with prize pools, live match results and standings, and block bookings for corporate and school events.' },
        { icon: ShieldCheck, title: 'Safe, enclosed pitch', text: 'Heavy-duty enclosure netting, an electronic scoreboard and match clock, and staff on site for every slot.' }
    ];

    return (<>
      <JsonLd id="turf-in-uttara" data={[
            webPageSchema({ path: PATH, title, description, type: 'WebPage', breadcrumbs: [{ name: 'Turf in Uttara', path: PATH }] }),
            faqSchema(faq)
        ]}/>

      <PageHero crumb="Turf in Uttara" eyebrow="Uttara · Sector 17 · Dhaka" eyebrowIcon={MapPin} title="Best Football Turf in" highlight="Uttara, Dhaka" description="Crossbar Metro Arena is a floodlit 7v7 football turf right beside Uttara Center Metro Station. FIFA-standard shock-pad grass, stadium lighting and online booking with bKash, open every day from early morning to past midnight." stats={[
            { label: 'From Metro', value: '2 min walk', icon: Train },
            { label: 'Floodlights', value: '400 lux', icon: Lightbulb },
            { label: 'Open', value: hours, icon: Clock },
            { label: 'Pitch', value: '7 vs 7', icon: Ruler }
        ]} actions={<>
          <Link href="/booking" className="btn-volt inline-flex items-center gap-2 px-5 py-3 rounded-xl text-sm">
            <Calendar className="w-4 h-4"/>
            <span>Book a slot</span>
          </Link>
          <a href={`tel:${String(venue.phone || VENUE_INFO.phone).replace(/[^0-9+]/g, '')}`} className="inline-flex items-center gap-2 px-5 py-3 rounded-xl text-sm font-bold border border-white/15 text-white hover:bg-white/5 transition-colors">
            <Phone className="w-4 h-4"/>
            <span>{venue.phone || VENUE_INFO.phone}</span>
          </a>
        </>}/>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16 space-y-14">

        {/* Intro */}
        <section aria-labelledby="intro-title" className="max-w-3xl space-y-4 text-sm sm:text-base text-slate-300 leading-relaxed">
          <h2 id="intro-title" className="text-2xl sm:text-3xl font-black uppercase text-white font-display">A turf in Uttara built for real football</h2>
          <p>
            Finding a good football turf in Uttara usually means trading off location, lighting, surface and price. Crossbar Metro Arena was built to get all four right: a full-size 7v7 pitch at Uttara Metro Center, Sector 17, with professional floodlights and a cushioned shock-pad surface that is easy on knees and ankles.
          </p>
          <p>
            Because the arena sits directly beside Uttara Center Metro Station on MRT Line-6, it is one of the easiest turfs in Dhaka to reach. It is a short ride from every Uttara sector, Diabari and the Airport area by road, and teams from Mirpur, Agargaon, Farmgate and Motijheel can come straight up the metro line. Every slot can be booked and paid for online, so there is no need to call around for availability.
          </p>
        </section>

        {/* Why players choose it */}
        <section aria-labelledby="why-title">
          <h2 id="why-title" className="text-2xl sm:text-3xl font-black uppercase text-white font-display mb-6">Why teams pick Crossbar Metro Arena</h2>
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {reasons.map(({ icon: Icon, title: t, text }) => (<div key={t} className="rounded-2xl border border-white/10 bg-slate-900/60 p-5">
                <div className="w-10 h-10 rounded-xl border border-emerald-500/25 bg-emerald-500/10 text-emerald-400 flex items-center justify-center mb-3">
                  <Icon className="w-5 h-5"/>
                </div>
                <h3 className="text-sm font-black text-white uppercase tracking-wide">{t}</h3>
                <p className="mt-1.5 text-xs sm:text-sm text-slate-400 leading-relaxed">{text}</p>
              </div>))}
          </div>
        </section>

        {/* Prices */}
        <section aria-labelledby="price-title">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 mb-5">
            <div>
              <h2 id="price-title" className="text-2xl sm:text-3xl font-black uppercase text-white font-display">Turf price in Uttara</h2>
              <p className="text-xs sm:text-sm text-slate-400 mt-1">Per 90-minute slot, for the whole pitch. Weekdays are {weekday.days}, weekends are {weekend.days}.</p>
            </div>
            <Link href="/booking" className="text-xs font-bold uppercase tracking-wider text-emerald-400 hover:text-emerald-300">Check live availability →</Link>
          </div>
          <div className="overflow-x-auto rounded-2xl border border-white/10">
            <table className="w-full text-left text-xs sm:text-sm">
              <caption className="sr-only">Football turf slot prices at Crossbar Metro Arena, Uttara</caption>
              <thead className="bg-white/[0.04] text-slate-400 uppercase text-[11px] tracking-wider">
                <tr>
                  <th scope="col" className="px-4 py-3">Slot</th>
                  <th scope="col" className="px-4 py-3">Time</th>
                  <th scope="col" className="px-4 py-3 text-right">Weekday</th>
                  <th scope="col" className="px-4 py-3 text-right">Weekend</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5">
                {slots.map(s => (<tr key={s.slotNumber} className="text-slate-300">
                    <td className="px-4 py-2.5 font-mono">{s.slotNumber}</td>
                    <td className="px-4 py-2.5 whitespace-nowrap">{s.displayTime}</td>
                    <td className="px-4 py-2.5 text-right font-bold text-white">{bdt(s.weekdayPrice)}</td>
                    <td className="px-4 py-2.5 text-right font-bold text-white">{bdt(s.weekendPrice)}</td>
                  </tr>))}
              </tbody>
            </table>
          </div>
        </section>

        {/* Getting there */}
        <section aria-labelledby="reach-title" className="grid lg:grid-cols-2 gap-6">
          <div className="space-y-3 text-sm sm:text-base text-slate-300 leading-relaxed">
            <h2 id="reach-title" className="text-2xl sm:text-3xl font-black uppercase text-white font-display">How to reach the turf</h2>
            <p><strong className="text-white">Address:</strong> {venue.address || VENUE_INFO.address}</p>
            <p><strong className="text-white">By metro:</strong> take MRT Line-6 to Uttara Center station. The arena is beside the station, about a two-minute walk from the exit.</p>
            <p><strong className="text-white">By car or bike:</strong> free guarded parking is available on site.</p>
            <div className="flex flex-wrap gap-3 pt-2">
              <a href={venue.googleMapsUrl || VENUE_INFO.googleMapsUrl} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold border border-white/15 text-white hover:bg-white/5">
                <MapPin className="w-4 h-4"/> Open in Google Maps
              </a>
              <Link href="/venue" className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold border border-white/15 text-white hover:bg-white/5">
                <Train className="w-4 h-4"/> Full metro guide
              </Link>
            </div>
          </div>

          {/* Bangla summary for Bangla-language searches */}
          <div lang="bn" className={`${bangla.variable} rounded-2xl border border-white/10 bg-slate-900/60 p-6 space-y-3 text-base text-slate-300 leading-[1.8]`}>
            <h2 className="text-xl sm:text-2xl font-bold text-white">উত্তরায় সেরা ফুটবল টার্ফ</h2>
            <p>
              ক্রসবার মেট্রো অ্যারেনা উত্তরা সেক্টর ১৭-এ, উত্তরা সেন্টার মেট্রো স্টেশনের ঠিক পাশে। ১২০ ফুট x ৭৫ ফুট ৭ বনাম ৭ ফুটবল মাঠ, ৫০ মিমি শক-প্যাড আর্টিফিশিয়াল ঘাস এবং ৪০০-লাক্স এলইডি ফ্লাডলাইট, তাই রাতেও দিনের মতো খেলা যায়।
            </p>
            <p>
              প্রতিদিন {clockBn(facts.opens)} থেকে {clockBn(facts.closes)} পর্যন্ত {bnDigits(slotCount)}টি ৯০ মিনিটের স্লট। বিকাশ, নগদ বা কার্ডে অনলাইনে টার্ফ বুকিং করুন, সাথে সাথে ডিজিটাল ম্যাচ পাস পাবেন। ফ্রি পার্কিং, চেঞ্জিং রুম এবং নিয়মিত টুর্নামেন্ট আছে।
            </p>
            <div className="flex flex-wrap gap-3 pt-1">
              <Link href="/booking" className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-sm font-bold">
                <Calendar className="w-4 h-4"/> এখনই স্লট বুক করুন
              </Link>
              <Link href="/booking-guide" className="inline-flex items-center px-4 py-2.5 rounded-xl border border-white/15 text-white hover:bg-white/5 text-sm font-semibold">
                বুকিং করার নিয়ম
              </Link>
            </div>
          </div>
        </section>

        {/* More pages */}
        <nav aria-label="More about the arena" className="flex flex-wrap gap-2 text-xs">
          <Link href="/about" className="px-3 py-2 rounded-xl border border-white/10 text-slate-300 hover:text-white hover:bg-white/5">Facilities &amp; full price table</Link>
          <Link href="/events" className="px-3 py-2 rounded-xl border border-white/10 text-slate-300 hover:text-white hover:bg-white/5">Football tournaments in Dhaka</Link>
          <Link href="/results" className="px-3 py-2 rounded-xl border border-white/10 text-slate-300 hover:text-white hover:bg-white/5">Match results &amp; standings</Link>
          <Link href="/gallery" className="px-3 py-2 rounded-xl border border-white/10 text-slate-300 hover:text-white hover:bg-white/5">Photos of the turf</Link>
        </nav>
      </div>

      <div className={bangla.variable}>
        <ArenaFaq items={faq} eyebrow="Turf in Uttara" title="Questions about turfs in Uttara" intro="Answers for teams looking for a football turf in Uttara, Dhaka."/>
      </div>
    </>);
}
