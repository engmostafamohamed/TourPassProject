import type { Metadata } from 'next';
import { getTranslations, setRequestLocale } from 'next-intl/server';

import { currencyToShow, fetchSettings } from '@/core/lib/currency';
import { ProgrammesPage, filtersFromParams } from '@/features/programmes';

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const t = await getTranslations({ locale: (await params).locale, namespace: 'meta' });

  return { title: t('programmesTitle'), description: t('programmesDescription') };
}

/**
 * The route. It reads the query string and hands it to the feature — everything else lives in
 * `features/programmes`, so the same list can be rendered somewhere else without moving a file
 * (INFRASTRUCTURE.md §6.4).
 *
 * The currency is read here, from the cookie, and passed down. The server has to know it before
 * it asks the API, because the API is what converts: a page that fetched dollars and converted
 * them itself would be a browser deciding money (`D7`).
 */
export default async function Page({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  setRequestLocale((await params).locale);

  const settings = await fetchSettings();
  const currency = await currencyToShow(settings);

  return <ProgrammesPage filters={filtersFromParams(await searchParams)} currency={currency} />;
}
