import Link from 'next/link';
import { Calendar, ChevronRight, Home, Phone } from 'lucide-react';
import { buildMetadata, webPageSchema, faqSchema } from '../../../lib/seo';
import { JsonLd } from '../../../components/JsonLd';
import { ArenaFaq } from '../../../components/ArenaFaq';
import { bangla } from '../../../components/banglaFont';
import { banglaFaq } from '../../../data/faq';
import { bnDigits, clockBn, rangeBn, takaBn } from '../../../lib/rateCard';
import { fetchRateFacts, fetchVenue } from '../../../lib/seoData';

/**
 * Bangla booking guide: how to book, every slot's price, the house rules and the FAQ.
 * Server component, and every price, time and rule comes from the admin settings (refreshed every 10 minutes).
 */
export const revalidate = 600;

const PATH = '/booking-guide';
const title = 'টার্ফ বুকিং গাইড: নিয়ম, ভাড়া ও সময়';
const describe = (f) => `উত্তরায় অনলাইনে ফুটবল টার্ফ বুক করার নিয়ম বাংলায়। স্লটের সময়, ভাড়া, ${takaBn(f.advance)} অগ্রিম, বিকাশ ও নগদে পেমেন্ট, বাতিল আর টাকা ফেরতের তথ্য।`;

export const generateMetadata = async () => buildMetadata({
    title,
    description: describe(await fetchRateFacts()),
    path: PATH,
    locale: 'bn_BD',
    keywords: ['টার্ফ বুকিং', 'টার্ফ বুকিং নিয়ম', 'উত্তরা টার্ফ ভাড়া', 'বিকাশে টার্ফ বুকিং', 'ফুটবল মাঠ ভাড়া ঢাকা', 'অনলাইন টার্ফ বুকিং']
});

export default async function BookingGuidePage() {
    const [venue, f] = await Promise.all([fetchVenue(), fetchRateFacts()]);
    const faq = banglaFaq(f);

    const steps = [
        { title: 'তারিখ বেছে নিন', text: `বুকিং পেজ খুলে খেলার তারিখ ঠিক করুন। আজ থেকে ${bnDigits(f.windowDays)} দিন পর্যন্ত যেকোনো তারিখ বুক করা যায়।` },
        { title: 'সময় বেছে নিন', text: 'কোন স্লট ফাঁকা আছে আর কত দাম, সব সেখানেই দেখা যায়। প্রতিটি স্লট ৯০ মিনিটের।' },
        { title: 'নাম আর মোবাইল নম্বর দিন', text: 'অ্যাকাউন্ট খোলার দরকার নেই। বুকিংয়ের খবর এই নম্বরেই যাবে, তাই নম্বরটি দেখে দিন।' },
        { title: 'অগ্রিম টাকা দিন', text: `বিকাশ, নগদ বা কার্ডে ${takaBn(f.advance)} অগ্রিম দিন। চাইলে পুরো টাকাও একবারে দিতে পারেন। টাকা দেওয়ার জন্য স্লটটি ${bnDigits(f.holdMinutes)} মিনিট ধরে রাখা হয়।` },
        { title: 'ম্যাচ পাস নিয়ে মাঠে আসুন', text: 'টাকা দেওয়া হলে বুকিং কোডসহ ডিজিটাল ম্যাচ পাস পাবেন। মাঠে এসে পাসটি দেখান, বাকি টাকা দিন, তারপর খেলা শুরু।' }
    ];

    const rules = [
        `মাঠ খোলা থাকে প্রতিদিন ${clockBn(f.opens)} থেকে ${clockBn(f.closes)} পর্যন্ত।`,
        `রাত ১২টার পরের স্লট আগের দিনের তারিখে ধরা হয়। যেমন, শুক্রবার রাত ১২:০০টার স্লট নিতে চাইলে শুক্রবারের তারিখ বেছে নিন।`,
        'টার্ফ শু (TF) বা রাবারের স্টাডওয়ালা বুট (AG) পরে খেলতে হবে। লোহার স্টাড চলবে না।',
        `বুকিং বাতিল করতে চাইলে খেলা শুরুর অন্তত ${bnDigits(f.cancellationHours)} ঘণ্টা আগে জানান।`
    ];

    return (<div lang="bn" className={bangla.variable}>
      <JsonLd id="booking-guide" data={[
            webPageSchema({ path: PATH, title, description: describe(f), language: 'bn', breadcrumbs: [{ name: 'বুকিং গাইড', path: PATH }] }),
            faqSchema(faq)
        ]}/>

      <header className="relative overflow-hidden border-b border-white/5">
        <div className="absolute inset-0 pitch-grid pointer-events-none"/>
        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-8 pb-10 sm:pt-12 sm:pb-14">
          <nav aria-label="ব্রেডক্রাম্ব" className="flex items-center gap-1.5 text-sm text-slate-400 mb-5">
            <Link href="/" className="flex items-center gap-1 py-2 -my-2 hover:text-emerald-400 transition-colors">
              <Home className="w-3.5 h-3.5"/>
              <span>হোম</span>
            </Link>
            <ChevronRight className="w-3 h-3"/>
            <span className="text-slate-300">বুকিং গাইড</span>
          </nav>
          <h1 className="text-4xl sm:text-5xl font-bold leading-[1.35] text-white">টার্ফ বুকিং গাইড</h1>
          <p className="mt-3 max-w-2xl text-lg leading-[1.8] text-slate-300">
            ক্রসবার মেট্রো অ্যারেনায় অনলাইনে স্লট বুক করবেন যেভাবে। ভাড়া, সময় আর মাঠের নিয়মও এখানে আছে।
          </p>
          <div className="mt-6 flex flex-wrap gap-3">
            <Link href="/booking" className="btn-volt inline-flex items-center gap-2 px-5 py-3 rounded-xl text-base">
              <Calendar className="w-4 h-4"/>
              <span>স্লট বুক করুন</span>
            </Link>
            {venue.phone ? (<a href={`tel:${String(venue.phone).replace(/[^0-9+]/g, '')}`} className="inline-flex items-center gap-2 px-5 py-3 rounded-xl text-base font-semibold border border-white/15 text-white hover:bg-white/5 transition-colors">
                <Phone className="w-4 h-4"/>
                <span>ফোন করুন: {bnDigits(venue.phone)}</span>
              </a>) : null}
          </div>
        </div>
      </header>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16 space-y-16">
        <section aria-labelledby="steps-title">
          <h2 id="steps-title" className="text-2xl sm:text-3xl font-bold leading-[1.4] text-white">যেভাবে বুক করবেন</h2>
          <ol className="mt-6 max-w-3xl">
            {steps.map((step, i) => (<li key={step.title} className="relative flex gap-5 pb-8 last:pb-0">
                {i < steps.length - 1 ? <span className="absolute left-[21px] top-12 bottom-1 w-px bg-emerald-500/30" aria-hidden="true"/> : null}
                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-emerald-500/40 bg-emerald-500/10 text-xl font-bold leading-none text-emerald-300">{bnDigits(i + 1)}</span>
                <div className="pt-1.5">
                  <h3 className="text-lg sm:text-xl font-semibold leading-[1.5] text-white">{step.title}</h3>
                  <p className="mt-1 text-base leading-[1.8] text-slate-300">{step.text}</p>
                </div>
              </li>))}
          </ol>
        </section>

        <section aria-labelledby="price-title">
          <h2 id="price-title" className="text-2xl sm:text-3xl font-bold leading-[1.4] text-white">স্লটের সময় ও ভাড়া</h2>
          <p className="mt-2 max-w-3xl text-base leading-[1.8] text-slate-300">
            প্রতিটি স্লট ৯০ মিনিটের। ভাড়া পুরো মাঠের, জনপ্রতি নয়।
          </p>
          <div className="mt-5 max-w-3xl overflow-hidden rounded-2xl border border-white/10">
            <table className="w-full text-left text-[15px] sm:text-base">
              <caption className="sr-only">প্রতিটি স্লটের সময় ও ভাড়া (টাকা)</caption>
              <thead className="bg-white/[0.04] text-sm text-slate-300">
                <tr>
                  <th scope="col" className="px-3 sm:px-5 py-3 font-semibold">সময়</th>
                  <th scope="col" className="px-3 sm:px-5 py-3 text-right font-semibold">{f.weekday.daysBn}</th>
                  <th scope="col" className="px-3 sm:px-5 py-3 text-right font-semibold">{f.weekend.daysBn}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5">
                {f.slots.map(s => (<tr key={s.slotNumber} className="text-slate-300">
                    <th scope="row" className="px-3 sm:px-5 py-3 font-normal">{rangeBn(s.startTime, s.endTime)}</th>
                    <td className="px-3 sm:px-5 py-3 text-right font-semibold text-white whitespace-nowrap">{takaBn(s.weekdayPrice)}</td>
                    <td className="px-3 sm:px-5 py-3 text-right font-semibold text-white whitespace-nowrap">{takaBn(s.weekendPrice)}</td>
                  </tr>))}
              </tbody>
            </table>
          </div>
        </section>

        <section aria-labelledby="rules-title" className="max-w-3xl">
          <h2 id="rules-title" className="text-2xl sm:text-3xl font-bold leading-[1.4] text-white">মনে রাখুন</h2>
          <ul className="mt-5 space-y-3 text-base leading-[1.8] text-slate-300">
            {rules.map(rule => (<li key={rule} className="flex gap-3">
                <span className="mt-[0.75em] h-1.5 w-1.5 shrink-0 rounded-full bg-emerald-400" aria-hidden="true"/>
                <span>{rule}</span>
              </li>))}
          </ul>
          <p className="mt-5 text-base leading-[1.8] text-slate-300">
            পুরো নিয়ম ইংরেজিতে পড়ুন: <Link href="/refund-policy" lang="en" className="text-emerald-300 underline underline-offset-4 hover:text-emerald-200">Refund &amp; Cancellation Policy</Link> এবং <Link href="/terms" lang="en" className="text-emerald-300 underline underline-offset-4 hover:text-emerald-200">Terms &amp; Conditions</Link>।
          </p>
        </section>
      </div>

      <ArenaFaq lang="bn" items={faq} eyebrow="প্রশ্ন ও উত্তর" title="যা সবাই জানতে চান" ctaLabel="স্লট বুক করুন"/>
    </div>);
}
