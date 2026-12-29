/**
 * Visible FAQ content. The same lists feed the FAQPage JSON-LD, so every answer here must stay on the page
 * (Google only honours FAQ markup that users can see).
 *
 * Each list is built from `rateFacts(pricing)` (lib/rateCard.js), so prices, hours, the advance and the
 * cancellation window always match the saved settings. Never type an amount or a time into an answer.
 */
import { bdt, bnDigits, clock12, clockBn, takaBn } from '../lib/rateCard';

/** "BDT 3,500 to BDT 5,500", or one figure when every slot costs the same */
const span = ({ min, max }) => (min === max ? bdt(min) : `${bdt(min)} to ${bdt(max)}`);
/** "৩,৫০০ থেকে ৫,৫০০ টাকা" */
const spanBn = ({ min, max }) => (min === max ? takaBn(min) : `${bnDigits(min)} থেকে ${takaBn(max)}`);

/** Booking FAQ: home page and /booking. */
export const bookingFaq = (f) => [
    {
        q: 'How do I book a football turf slot at Crossbar Metro Arena?',
        a: `Open the Book a Slot page, pick a date up to ${f.windowDays} days ahead, choose one of the ${f.slotCount} daily 90-minute slots, enter your name and mobile number, and pay online. You can pay the ${bdt(f.advance)} advance or the full amount with bKash, Nagad or any Visa or Mastercard through EPS. Your digital match pass is issued as soon as the payment is confirmed.`
    },
    {
        q: 'How much does a 90-minute turf slot cost in Uttara?',
        a: `Weekday slots (${f.weekday.days}) cost ${span(f.weekday)} and weekend slots (${f.weekend.days}) cost ${span(f.weekend)} per 90 minutes, depending on the time of day. The price is for the whole pitch, not per player. All ${f.slotCount} slot rates are listed on the home page, the About page and in the booking calendar.`
    },
    {
        q: 'Can I cancel or reschedule my turf booking?',
        a: `Yes, up to ${f.cancellationHours} hours before kick-off. With an account you can cancel from your customer panel. If you booked as a guest, call or WhatsApp the arena desk with your booking code. The desk can also move your booking to another free slot. The Refund & Cancellation Policy page explains what happens to the money you paid.`
    },
    {
        q: 'Do I need an account to book a slot?',
        a: 'No. You can book as a guest with your name and a Bangladeshi mobile number. A free player account lets you see all your passes, manage your team and post match results from one place.'
    },
    {
        q: 'What footwear is allowed on the turf?',
        a: 'Turf shoes (TF) or rubber moulded studs (AG) are required on the 50 mm shock-pad artificial grass. Metal or screw-in studs are not allowed.'
    }
];

/** FAQ on the /turf-in-uttara landing page. */
export const uttaraTurfFaq = (f) => [
    {
        q: 'Which is the best football turf in Uttara?',
        a: `The best turf for your team depends on location, lighting, surface, pitch size and price. Crossbar Metro Arena is a 120 ft x 75 ft 7v7 pitch with 50 mm shock-pad artificial grass, 400-lux LED floodlights and an electronic scoreboard, open ${clock12(f.opens)} to ${clock12(f.closes)} every day. It sits beside Uttara Center Metro Station in Sector 17, so teams from across Dhaka can reach it by MRT Line-6 without traffic, and every slot can be booked online with bKash, Nagad or card.`
    },
    {
        q: 'Where is the turf in Uttara located?',
        a: 'Crossbar Metro Arena is at Uttara Metro Center, Sector 17, Dhaka 1230, a two-minute walk from Uttara Center Metro Station on MRT Line-6, with free guarded parking for cars and bikes.'
    },
    {
        q: 'How much does it cost to rent a turf in Uttara?',
        a: `A 90-minute slot costs ${span(f.weekday)} on weekdays (${f.weekday.days}) and ${span(f.weekend)} on weekends (${f.weekend.days}).${f.cheapest ? ` The cheapest weekday slots run from ${clock12(f.cheapest.start)} to ${clock12(f.cheapest.end)}.` : ''} The full slot-by-slot price table is on this page and in the booking calendar.`
    },
    {
        q: 'Can I book an Uttara turf online with bKash?',
        a: `Yes. Open the Book a Slot page, choose a date up to ${f.windowDays} days ahead and one of the ${f.slotCount} daily slots, and pay the ${bdt(f.advance)} advance or the full amount with bKash, Nagad or any Visa or Mastercard. The digital match pass is issued as soon as the payment is confirmed.`
    },
    {
        q: 'Is the turf open late at night?',
        a: `Yes. The arena is open every day from ${clock12(f.opens)} to ${clock12(f.closes)}, and the last slot runs from ${clock12(f.lastSlot.start)} to ${clock12(f.lastSlot.end)} under full floodlights.`
    }
];

/** Bangla FAQ: /booking-guide (all of it) and /turf-in-uttara (the first two). `lang` marks the text for screen readers and fonts. */
export const banglaFaq = (f) => [
    {
        q: 'উত্তরায় ভালো ফুটবল টার্ফ কোথায়?',
        a: `ক্রসবার মেট্রো অ্যারেনা উত্তরা সেক্টর ১৭-এ, উত্তরা সেন্টার মেট্রো স্টেশনের পাশেই। স্টেশন থেকে হেঁটে ২ মিনিট। মাঠের মাপ ১২০ ফুট x ৭৫ ফুট, খেলা হয় ৭ বনাম ৭। আছে ৫০ মিমি শক-প্যাড আর্টিফিশিয়াল ঘাস, ৪০০-লাক্স এলইডি ফ্লাডলাইট আর ফ্রি পার্কিং। প্রতিদিন ${clockBn(f.opens)} থেকে ${clockBn(f.closes)} পর্যন্ত খোলা।`
    },
    {
        q: 'উত্তরায় টার্ফ ভাড়া কত?',
        a: `৯০ মিনিটের একটি স্লটের ভাড়া ${f.weekday.daysBn}বার ${spanBn(f.weekday)}, আর ${f.weekend.daysBn}বার ${spanBn(f.weekend)}। সময় অনুযায়ী দাম বদলায়। ভাড়া পুরো মাঠের, জনপ্রতি নয়।`
    },
    {
        q: 'বুকিং করতে কত টাকা অগ্রিম দিতে হয়?',
        a: `${takaBn(f.advance)} অগ্রিম দিলেই স্লট আপনার। চাইলে পুরো টাকাও একবারে দিতে পারেন। অগ্রিম দিলে বাকি টাকা মাঠে এসে দেবেন।`
    },
    {
        q: 'কীভাবে টাকা দেব?',
        a: 'বিকাশ, নগদ অথবা ভিসা বা মাস্টারকার্ড দিয়ে অনলাইনে টাকা দিতে পারবেন। পেমেন্ট হয় ইপিএস (EPS) পেমেন্ট পেজে।'
    },
    {
        q: 'অ্যাকাউন্ট ছাড়া কি বুকিং করা যায়?',
        a: 'হ্যাঁ। শুধু নাম আর মোবাইল নম্বর দিলেই হবে। অ্যাকাউন্ট খুললে সব বুকিং এক জায়গায় দেখতে পারবেন, আর নিজেই বুকিং বাতিল করতে পারবেন।'
    },
    {
        q: 'বুকিং বাতিল করলে টাকা ফেরত পাব?',
        a: `খেলা শুরুর অন্তত ${bnDigits(f.cancellationHours)} ঘণ্টা আগে বাতিল করলে আপনার দেওয়া টাকা ফেরতের তালিকায় যাবে। এর পরে বাতিল করতে চাইলে মাঠের ডেস্কে ফোন করুন।`
    },
    {
        q: 'কত দিন আগে বুকিং করা যায়?',
        a: `আজ থেকে ${bnDigits(f.windowDays)} দিন পর্যন্ত যেকোনো তারিখের স্লট বুক করতে পারবেন।`
    },
    {
        q: 'কী জুতা পরে খেলা যাবে?',
        a: 'টার্ফ শু (TF) অথবা রাবারের স্টাডওয়ালা বুট (AG) পরতে হবে। লোহার স্টাড বা স্ক্রু লাগানো বুট পরে মাঠে নামা যাবে না।'
    }
].map(item => ({ ...item, lang: 'bn' }));

/** FAQ on /about. */
export const aboutFaq = (f) => [
    {
        q: 'Where is Crossbar Metro Arena located?',
        a: 'Crossbar Metro Arena is at Uttara Metro Center, Sector 17, Dhaka 1230, directly beside Uttara Center Metro Station on MRT Line-6. It is a two-minute walk from the station exit and has free guarded parking for cars and bikes.'
    },
    {
        q: 'What are the opening hours of the turf?',
        a: `The arena is open every day from ${clock12(f.opens)} to ${clock12(f.closes)}. The day is divided into ${f.slotCount} fixed 90-minute slots, so there is always a clear kick-off and finish time.`
    },
    {
        q: 'What size is the pitch and what format can we play?',
        a: 'The main turf measures 120 ft x 75 ft, a FIFA-standard small-sided pitch built for 7v7 football, and it comfortably hosts 5v5 to 8v8 matches with 10 to 16 players. The surface is 50 mm monofilament shock-pad artificial grass with cool infill.'
    },
    {
        q: 'Is the turf floodlit for night matches?',
        a: 'Yes. Pro 400-lux high-mast LED floodlights light the entire pitch, so evening and late-night slots play like a stadium with no shadows. An electronic scoreboard and match clock are included with every slot.'
    },
    ...bookingFaq(f).slice(0, 2),
    {
        q: 'Can we host a tournament or corporate football event?',
        a: 'Yes. Crossbar Metro Arena runs 7v7 and 5v5 knockout and league tournaments with cash prize pools, and the pitch can be block-booked for corporate cups, school leagues and community events. See the Events page for open registrations or contact the arena desk for a custom package.'
    },
    {
        q: 'What facilities are available for players?',
        a: 'Covered player dugouts, changing rooms and restrooms with daily sanitation, a warm-up deck, an in-house shop for match balls, shin guards, grip socks and hydration, plus free guarded parking and the metro skyline view.'
    }
];
