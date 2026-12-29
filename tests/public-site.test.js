import { describe, it, expect } from 'vitest';
import { SCHEDULE_SLOTS_DEFINITION, SLOT_SCHEDULE_VERSION, UNNAMED_TEAM } from '@/data/initialData';
import { POLICY_LINKS } from '@/data/policyLinks';
import { aboutFaq, banglaFaq, bookingFaq, uttaraTurfFaq } from '@/data/faq';
import { advanceOf, bdt, rateFacts, takaBn } from '@/lib/rateCard';
import { parseVideo, photoAlt, responsiveImage, sizedImage } from '@/lib/media';
import { afterMidnightNote } from '@/lib/dateUtils';
import { resolveSiteUrl } from '@/lib/seo';
import { publicProduct, publicSettings } from '@/lib/seoData';
import { estimateSmsParts } from '@/lib/smsUtils';
import { buildBookingConfirmedSms, buildPaymentSuccessSms, buildPreMatchReminderSms } from '@/service/sms-service';
import robots from '@/app/robots';

describe('one rate card for every page', () => {
    // Weekday prices 100 above the built-in ones, and a different advance
    const changed = {
        advanceAmount: 800,
        slotPrices: SCHEDULE_SLOTS_DEFINITION.map(s => ({ ...s, weekdayPrice: s.weekdayPrice + 100 }))
    };

    it('describes the built-in schedule while nothing is saved', () => {
        const f = rateFacts(undefined);
        expect(f.slotCount).toBe(13);
        expect([f.weekday.min, f.weekday.max]).toEqual([3500, 5500]);
        expect([f.weekend.min, f.weekend.max]).toEqual([4000, 7000]);
        expect([f.advance, f.holdMinutes, f.windowDays, f.cancellationHours]).toEqual([500, 10, 60, 24]);
    });

    it('follows the prices and the advance saved by the admin', () => {
        const f = rateFacts(changed);
        expect([f.weekday.min, f.weekday.max, f.advance]).toEqual([3600, 5600, 800]);
        expect(advanceOf(changed)).toBe(800);
        expect(JSON.stringify(bookingFaq(f))).toContain(bdt(800));
        expect(JSON.stringify(banglaFaq(f))).toContain(takaBn(800));
        expect(JSON.stringify([bookingFaq(f), uttaraTurfFaq(f), aboutFaq(f)])).not.toContain(bdt(500));
    });

    it('answers every question', () => {
        for (const list of [bookingFaq, uttaraTurfFaq, banglaFaq, aboutFaq]) {
            for (const { q, a } of list(rateFacts(undefined))) {
                expect(q.trim().length).toBeGreaterThan(5);
                expect(a.trim().length).toBeGreaterThan(20);
                expect(`${q} ${a}`).not.toMatch(/undefined|NaN|null|\[object/);
            }
        }
    });
});

describe('photos and videos added by link', () => {
    it('asks Cloudinary for a small copy in a modern format and leaves other hosts alone', () => {
        const photo = 'https://res.cloudinary.com/demo/image/upload/v1/arena/pitch.jpg';
        expect(sizedImage(photo, 800)).toBe('https://res.cloudinary.com/demo/image/upload/f_auto,q_auto,c_limit,w_800/v1/arena/pitch.jpg');
        expect(responsiveImage(photo, [400, 800]).srcSet).toMatch(/w_400\/.* 400w, .*w_800\/.* 800w$/);
        expect(responsiveImage('https://example.com/a.jpg')).toEqual({ src: 'https://example.com/a.jpg' });
        expect(sizedImage('', 800)).toBe('');
    });

    it('plays YouTube links and video files, and nothing else', () => {
        const embed = 'https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ';
        for (const link of ['https://www.youtube.com/watch?v=dQw4w9WgXcQ&t=5', 'https://youtu.be/dQw4w9WgXcQ?si=x', 'https://m.youtube.com/shorts/dQw4w9WgXcQ']) {
            expect(parseVideo(link)).toMatchObject({ kind: 'youtube', embedUrl: embed });
        }
        expect(parseVideo('https://cdn.example.com/night-match.mp4')).toMatchObject({ kind: 'file' });
        for (const link of ['', 'javascript:alert(1)', 'http://youtu.be/dQw4w9WgXcQ', 'https://youtube.com.evil.test/watch?v=dQw4w9WgXcQ', 'https://www.facebook.com/watch/1']) {
            expect(parseVideo(link)).toBeNull();
        }
    });

    it('writes alt text that names the place once', () => {
        expect(photoAlt({ title: 'Night match' })).toBe('Night match, Crossbar Metro Arena, Uttara');
        expect(photoAlt({ title: 'Crossbar goal line' })).toBe('Crossbar goal line');
        expect(photoAlt({})).toContain('Football turf');
    });
});

describe('what the public pages reveal', () => {
    it('never hands gateway or SMS credentials to the browser', () => {
        const doc = {
            _id: 'x', phone: '01796-337133', advanceAmount: 500, slotScheduleVersion: SLOT_SCHEDULE_VERSION,
            slotPrices: [{ slotNumber: 1, weekdayPrice: 4000, _id: 'internal' }],
            epsUsername: 'secret', epsPassword: 'secret', epsHashKey: 'secret', smsApiKey: 'secret', updatedBy: 'secret'
        };
        const shown = JSON.stringify(publicSettings(doc));
        expect(shown).toContain('01796-337133');
        expect(shown).not.toMatch(/secret|internal/);
        expect(JSON.stringify(publicProduct({ _id: 'p1', name: 'Ball', price: 900, createdBy: 'secret' }))).not.toContain('secret');
    });

    it('lets search engines load the scripts and the data that fill the public pages', () => {
        const [everyone] = robots().rules;
        expect(everyone.disallow).not.toContain('/_next/');
        expect(everyone.disallow).toEqual(expect.arrayContaining(['/admin/', '/customer/', '/api/']));
        expect(everyone.allow).toEqual(expect.arrayContaining(['/api/products$', '/api/settings$']));
        expect(everyone.allow).not.toContain('/api/settings');
    });

    it('uses https for the public address and keeps the host it is given', () => {
        expect(resolveSiteUrl('http://bookcrossbar.com/')).toBe('https://bookcrossbar.com');
        expect(resolveSiteUrl('https://www.bookcrossbar.com')).toBe('https://www.bookcrossbar.com');
        expect(resolveSiteUrl('')).toBe('https://www.bookcrossbar.com');
        expect(resolveSiteUrl('http://localhost:3000')).toBe('http://localhost:3000');
    });

    it('links the three policies', () => {
        expect(POLICY_LINKS.map(p => p.href)).toEqual(['/privacy-policy', '/terms', '/refund-policy']);
    });
});

describe('booking messages', () => {
    const booking = {
        bookingCode: 'CMA-AB1234', teamName: 'Uttara Metro Football Club', captainName: 'Rahim', date: '2026-12-28', startTime: '19:30',
        displayTime: '07:30 PM – 09:00 PM', totalPrice: 5500, advanceAmount: 500, dueAmount: 5000
    };
    const lateSlot = { ...booking, startTime: '24:00', displayTime: '12:00 AM – 01:30 AM' };

    it('link to the match pass and stay within two plain SMS', () => {
        for (const b of [booking, lateSlot]) {
            for (const text of [buildBookingConfirmedSms(b), buildPaymentSuccessSms(b, 500), buildPreMatchReminderSms(b)]) {
                const size = estimateSmsParts(text);
                expect(size.encoding).toBe('GSM-7');
                expect(size.parts).toBeLessThanOrEqual(2);
            }
            expect(buildPaymentSuccessSms(b, 500)).toContain('/booking?code=CMA-AB1234');
        }
    });

    it('greet the customer by name when the booking has no team name', () => {
        const text = buildBookingConfirmedSms({ ...booking, teamName: UNNAMED_TEAM });
        expect(text).toContain('for Rahim.');
        expect(text).not.toContain(UNNAMED_TEAM);
    });

    it('say which day a 12:00 AM slot really is', () => {
        expect(afterMidnightNote('2026-12-28', '24:00')).toMatch(/29 Dec 2026/);
        expect(afterMidnightNote('2026-12-28', '22:30')).toBe('');
        expect(afterMidnightNote(undefined, undefined)).toBe('');
        expect(buildPaymentSuccessSms(lateSlot, 500)).toMatch(/29 Dec 2026/);
        expect(buildPaymentSuccessSms(booking, 500)).not.toMatch(/midnight/);
    });
});
