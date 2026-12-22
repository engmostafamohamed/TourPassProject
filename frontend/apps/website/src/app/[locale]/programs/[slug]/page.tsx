import { pickText, type Language } from '@tourpass/shared';
import type { Metadata } from 'next';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import { notFound } from 'next/navigation';

import { currencyToShow, fetchSettings } from '@/core/lib/currency';
import {
  ProgrammePage,
  fetchDepartures,
  fetchProgramme,
  fetchProgrammeReviews,
  fetchQuote,
} from '@/features/programmes';

/**
 * The share card and the search result.
 *
 * Both come from the programme's SEO fields, which fall back to its own title and blurb when
 * they are unset — which is every programme in the seed. A share card that says "TourPass" for
 * all twelve trips is worse than one that repeats the title.
 *
 * In the language of the page: a link shared from an Arabic page must preview in Arabic, or the
 * preview and the page a reader lands on disagree.
 */
export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string; slug: string }>;
}): Promise<Metadata> {
  const { locale, slug } = await params;
  const t = await getTranslations({ locale, namespace: 'meta' });
  const programme = await fetchProgramme(slug);
  if (!programme) return { title: t('notFoundTitle') };

  const title = pickText(programme.seo.title, locale as Language);
  const description = pickText(programme.seo.description, locale as Language);

  return {
    title: `${title} · TourPass`,
    description,
    openGraph: { title, description, type: 'article' },
  };
}

export default async function Page({ params }: { params: Promise<{ locale: string; slug: string }> }) {
  const { locale, slug } = await params;
  setRequestLocale(locale);

  const settings = await fetchSettings();
  const currency = await currencyToShow(settings);

  const programme = await fetchProgramme(slug, currency);

  // A draft, an archived programme and a slug that never existed all land here, because the
  // API answers 404 to all three. The page cannot tell them apart, which is the point.
  if (!programme) notFound();

  // Asked for after the programme, not alongside it: if this one fails the page still has an
  // itinerary, a price and a guide, and only the dates are missing.
  // Both are asked for at once: neither needs the other's answer, and one after the other
  // would make the page as slow as the two requests added together.
  // The quote joins them: the standard price for one adult, so the page carries a real figure
  // before any JavaScript runs and a visitor without it still sees one (D7 — the browser never
  // works a price out for itself).
  const [departures, reviews, quote] = await Promise.all([
    fetchDepartures(slug, undefined, currency).catch((error: unknown) => {
      console.error('[programmes] the departures could not be loaded', error);
      return null;
    }),
    fetchProgrammeReviews(slug).catch((error: unknown) => {
      console.error('[programmes] the reviews could not be loaded', error);
      return null;
    }),
    fetchQuote(slug, {}, currency).catch((error: unknown) => {
      console.error('[programmes] the price could not be worked out', error);
      return null;
    }),
  ]);

  return <ProgrammePage programme={programme} departures={departures} reviews={reviews} quote={quote} />;
}
