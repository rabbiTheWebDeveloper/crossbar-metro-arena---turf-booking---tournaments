import Link from 'next/link';
import { ScrollText } from 'lucide-react';
import { PageHero } from './PageHero';
import { POLICY_LINKS } from '../data/policyLinks';

const longDate = (iso) => new Date(`${iso}T00:00:00Z`).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });

/** Plain <p>, <ul> and <table> inside a section get their styles from here, so the page files hold only the text. */
const PROSE = 'mt-3 space-y-3 text-base leading-relaxed text-slate-300 [&_ul]:list-disc [&_ul]:space-y-2 [&_ul]:pl-5 [&_li]:marker:text-emerald-500 [&_strong]:font-semibold [&_strong]:text-white [&_a]:text-emerald-300 [&_a]:underline [&_a]:underline-offset-4 [&_a]:hover:text-emerald-200';

/**
 * Shared layout of the three policy pages: title, section index, a readable text column and the contact details.
 * `sections` is [{ id, title, body }]; the ids are public link targets, so keep them when the wording changes.
 */
export function PolicyPage({ href, title, highlight, intro, updated, sections, venue }) {
    const tel = String(venue.phone || '').replace(/[^0-9+]/g, '');
    const contact = {
        id: 'contact',
        title: 'Contact us',
        body: (<>
            <p>Questions about this page, or about a booking? Talk to the arena desk.</p>
            <ul>
              {tel ? <li>Phone: <a href={`tel:${tel}`}>{venue.phone}</a></li> : null}
              {venue.whatsappUrl ? <li><a href={venue.whatsappUrl} target="_blank" rel="noopener noreferrer">Message us on WhatsApp</a></li> : null}
              {venue.email ? <li>Email: <a href={`mailto:${venue.email}`}>{venue.email}</a></li> : null}
              {venue.address ? <li>{venue.businessName}, {venue.address}</li> : null}
            </ul>
          </>)
    };
    const all = [...sections, contact];
    const others = POLICY_LINKS.filter(l => l.href !== href);

    return (<>
      <PageHero crumb={`${title} ${highlight}`} eyebrow="Our policies" eyebrowIcon={ScrollText} title={title} highlight={highlight} description={intro}/>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-14 lg:grid lg:grid-cols-[240px_minmax(0,1fr)] lg:gap-14">
        <nav aria-label="On this page" className="mb-10 lg:mb-0">
          <div className="lg:sticky lg:top-28">
            <div className="text-sm font-semibold text-white">On this page</div>
            <ul className="mt-2 border-l border-white/10">
              {all.map(s => (<li key={s.id}>
                  <a href={`#${s.id}`} className="block -ml-px border-l border-transparent pl-4 py-1.5 text-sm text-slate-400 hover:border-emerald-400 hover:text-white transition-colors">{s.title}</a>
                </li>))}
            </ul>
          </div>
        </nav>

        <article className="max-w-[68ch]">
          <p className="text-sm text-slate-400">Last updated <time dateTime={updated}>{longDate(updated)}</time></p>
          {all.map(s => (<section key={s.id} id={s.id} aria-labelledby={`${s.id}-title`} className="scroll-mt-28 mt-10 first-of-type:mt-6">
              <h2 id={`${s.id}-title`} className="text-xl sm:text-2xl font-bold text-white">{s.title}</h2>
              <div className={PROSE}>{s.body}</div>
            </section>))}

          <p className="mt-12 border-t border-white/10 pt-6 text-sm text-slate-400">
            See also:{' '}
            {others.map((l, i) => (<span key={l.href}>{i > 0 ? ' and ' : ''}<Link href={l.href} className="text-emerald-300 underline underline-offset-4 hover:text-emerald-200">{l.label}</Link></span>))}
          </p>
        </article>
      </div>
    </>);
}

export default PolicyPage;
