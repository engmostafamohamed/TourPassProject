// The tokens and the page defaults, for every route. Imported here and nowhere else, so a
// page cannot render without them (TP-426).
import '@tourpass/ui/base.css';

import { directionOf, type Language } from '@tourpass/shared';
import type { Metadata } from 'next';
import { NextIntlClientProvider, hasLocale } from 'next-intl';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import { notFound } from 'next/navigation';
import type { ReactNode } from 'react';

import { SiteShell } from '@/core/layout';
import { DealTicker, fetchDeals } from '@/features/home';
import { routing } from '@/i18n/routing';

/** Both languages are built at build time; nothing else is a locale. */
export function generateStaticParams(): { locale: Language }[] {
  return routing.locales.map((locale) => ({ locale }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: 'meta' });

  return { title: t('siteTitle'), description: t('siteDescription') };
}

/**
 * The document, in one language.
 *
 * Every page is drawn inside the shell: the deal bar, the header and the footer, so no route
 * has to remember to wear them.
 *
 * The deals are fetched here rather than inside the shell because the bar is on every page:
 * threading them through each one would mean every page knowing about deals, and fetching them
 * inside the shell would mean the shell did. A failure must not take the site down — a visitor
 * who cannot see an offer has lost an offer, one who cannot see the page has lost the site —
 * so a request that fails leaves the bar undrawn and nothing else.
 *
 * `lang` and `dir` are on `<html>` and not on a wrapper, because `dir` has to be above
 * everything for the page to mirror (`TP-272` settled the same question for the dashboards).
 */
export default async function LocaleLayout({
  children,
  params,
}: {
  children: ReactNode;
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;

  // The locale comes out of the URL, so `/xx/programmes` is a value a stranger chose. 404 is
  // the honest answer: we do not have that language, and rendering English under an Arabic
  // address would publish a page nobody asked for at an address nobody should link to.
  if (!hasLocale(routing.locales, locale)) notFound();

  setRequestLocale(locale);

  const offers = await fetchDeals().catch(() => []);

  return (
    <html lang={locale} dir={directionOf(locale)}>
      <body>
        <NextIntlClientProvider>
          <SiteShell banner={<DealTicker offers={offers} />}>{children}</SiteShell>
        </NextIntlClientProvider>
      </body>
    </html>
  );
}
