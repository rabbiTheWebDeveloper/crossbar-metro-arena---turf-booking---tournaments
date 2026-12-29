import { Hind_Siliguri } from 'next/font/google';

/**
 * Hind Siliguri for Bangla text, self-hosted by next/font. Pages with Bangla copy put `bangla.variable` on a wrapper;
 * globals.css gives it to every element marked lang="bn" (other pages fall back to the phone's own Bangla font).
 */
export const bangla = Hind_Siliguri({ subsets: ['bengali', 'latin'], weight: ['400', '600', '700'], display: 'swap', variable: '--font-bangla' });
