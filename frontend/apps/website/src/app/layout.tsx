// The tokens and the page defaults, for every route. Imported here and nowhere else, so a
// page cannot render without them (TP-426).
import '@tourpass/ui/base.css';

import type { Metadata } from 'next';
import type { ReactNode } from 'react';

import { SiteShell } from '@/core/layout';
import { DealTicker, fetchDeals } from '@/features/home';

export const metadata: Metadata = {
  title: 'TourPass — tours in Egypt',
  description:
    'Multi-day programmes, city-to-city routes and single day trips, run by our own guides ' +
    'and vehicles. Prices on the front.',
};

/**
 * The root layout. Every page is drawn inside the shell: the deal bar, the header and the
 * footer, so no route has to remember to wear them.
 *
 * The deals are fetched here rather than inside the shell because the bar is on every page:
 * threading them through each one would mean every page knowing about deals, and fetching them
 * inside the shell would mean the shell did. A failure must not take the site down — a visitor
 * who cannot see an offer has lost an offer, one who cannot see the page has lost the site —
 * so a request that fails leaves the bar undrawn and nothing else.
 *
 * `lang` and `dir` become dynamic when Arabic routing lands under /ar: every text a traveller
 * reads exists in English and Arabic, and Arabic pages are dir="rtl".
 */
export default async function RootLayout({ children }: { children: ReactNode }) {
  const offers = await fetchDeals().catch(() => []);

  return (
    <html lang="en" dir="ltr">
      <body>
        <SiteShell banner={<DealTicker offers={offers} />}>{children}</SiteShell>
      </body>
    </html>
  );
}
