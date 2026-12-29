import { buildMetadata, siteConfig, webPageSchema } from '../../../lib/seo';
import { JsonLd } from '../../../components/JsonLd';
import { PolicyPage } from '../../../components/PolicyPage';
import { fetchVenue } from '../../../lib/seoData';

/**
 * This page describes what the code does. Update it when a feature starts collecting, showing or sharing
 * something new (a new form field, a public list, another outside service).
 */
export const revalidate = 600;

const PATH = '/privacy-policy';
const UPDATED = '2026-12-28'; // change this when the wording changes
const title = 'Privacy Policy';
const description = 'What Crossbar Metro Arena collects when you book, play or shop with us, why we need it, who else can see it, and how to have it corrected or deleted.';

export const metadata = buildMetadata({ title, description, path: PATH });

export default async function PrivacyPolicyPage() {
    const venue = await fetchVenue();
    const analytics = Boolean(siteConfig.gaMeasurementId); // the script in app/layout.jsx loads under the same condition

    const sections = [
        {
            id: 'collect',
            title: 'What we collect',
            body: (<ul>
                <li><strong>When you book:</strong> your name and mobile number, the team name, match type, extras and note if you fill them in, and the amount and reference of your payment.</li>
                <li><strong>When you open an account:</strong> your name, mobile number, playing position and password, plus your email address if you give us one. Passwords are stored in a scrambled form that we cannot read.</li>
                <li><strong>When you add a team, post a challenge or enter a tournament:</strong> the captain’s contact details and the names, positions and phone numbers you add for your players.</li>
                <li><strong>When you reserve something from the shop:</strong> your name, mobile number and the items.</li>
                <li><strong>At the arena desk:</strong> our staff keep a customer record with your contact details and booking history, and may add notes to it.</li>
              </ul>)
        },
        {
            id: 'use',
            title: 'Why we use it',
            body: (<ul>
                <li>To hold your slot, take your payment and issue your match pass.</li>
                <li>To text you a confirmation, and a reminder 15 minutes before kick-off.</li>
                <li>To run tournaments and publish results.</li>
                <li>To send refunds and answer your questions.</li>
                <li>To tell you by SMS about offers and events at the arena. You can ask us to stop at any time.</li>
                <li>To protect the site. We use your internet (IP) address to limit repeated attempts.</li>
              </ul>)
        },
        {
            id: 'public',
            title: 'What other people can see',
            body: (<ul>
                <li><strong>Booking calendar:</strong> the date, the slot and your team name. Not your name or number. If you leave the team name empty, it says “Private booking”.</li>
                <li><strong>Challenges:</strong> your team and captain name. When a challenge is accepted, both captains get each other’s number.</li>
                <li><strong>Team pages:</strong> team, captain and player names, and their positions. Phone numbers are hidden.</li>
                <li><strong>Match results:</strong> team names, scores and the names of the scorers.</li>
                <li><strong>Gallery:</strong> photos and videos taken at the arena. If you are in one and want it removed, call or email us.</li>
              </ul>)
        },
        {
            id: 'share',
            title: 'Who we share it with',
            body: (<>
                <p>We do not sell your information. These companies handle some of it so that the site can work:</p>
                <ul>
                  <li><strong>EPS</strong> takes the payments. It gets your name, mobile number, email address if we have one, the amount and your IP address. You enter your card or wallet details on the EPS page, so we never see them.</li>
                  <li><strong>sms.net.bd</strong> sends our text messages. It gets your number and the message.</li>
                  <li><strong>Google</strong> delivers our emails, and provides the map and the YouTube videos on our site.{analytics ? ' Google Analytics also counts visits to the site.' : ''}</li>
                  <li><strong>Vercel</strong> hosts the website and <strong>MongoDB</strong> stores the data. Their servers may be outside Bangladesh.</li>
                  <li><strong>Open-Meteo</strong> provides the weather on our site. Your browser asks it directly, so it sees your IP address.</li>
                  <li><strong>WhatsApp</strong> opens only when you tap a WhatsApp button.</li>
                </ul>
              </>)
        },
        {
            id: 'cookies',
            title: 'Cookies',
            body: (<>
                <p>When you sign in, we set cookies that keep you signed in for up to 30 days. They are removed when you sign out. Your browser also remembers what is in your shop bag.</p>
                <p>{analytics ? 'Google Analytics sets its own cookies to count visits. We do not use advertising cookies.' : 'We do not use advertising or tracking cookies.'}</p>
              </>)
        },
        {
            id: 'keep',
            title: 'How long we keep it',
            body: (<p>Booking and payment records stay in our accounts. Your account stays open until you ask us to close it. One-time codes are deleted soon after they expire.</p>)
        },
        {
            id: 'choices',
            title: 'Your choices',
            body: (<ul>
                <li>Sign in to see your bookings, correct your details or change your password.</li>
                <li>Call or email us to get a copy of your information, or to have it corrected or deleted. We may have to keep the records of payments you made.</li>
                <li>Call or email us to stop SMS about offers.</li>
              </ul>)
        },
        {
            id: 'changes',
            title: 'Changes to this policy',
            body: (<p>When we change this policy, we update the date at the top.</p>)
        }
    ];

    return (<>
      <JsonLd id="privacy-policy" data={webPageSchema({ path: PATH, title, description, breadcrumbs: [{ name: title, path: PATH }] })}/>
      <PolicyPage href={PATH} title="Privacy" highlight="Policy" updated={UPDATED} venue={venue} sections={sections} intro="What we collect when you book, play or shop with us, why we need it, and who else can see it."/>
    </>);
}
