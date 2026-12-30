import type { Metadata } from 'next';
import { getTranslations, setRequestLocale } from 'next-intl/server';

import { ContactPage } from '@/features/contact';

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const t = await getTranslations({ locale: (await params).locale, namespace: 'meta' });
  return { title: t('contactTitle'), description: t('contactDescription') };
}

/**
 * `/contact` — the one written page with a layout of its own (`UC-W08`).
 *
 * The other five go through `ContentPageView`; this one puts a form beside the words, so the
 * feature draws both columns. See `about/page.tsx` for why the tab title is a catalogue key and
 * the page's own words are rows.
 *
 * `?programme=<slug>` is how a programme page sends somebody here with their question already
 * about that trip. It is read here and nowhere else, so the feature takes a slug and not a URL.
 */
export default async function Page({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  setRequestLocale((await params).locale);

  const asked = (await searchParams)['programme'];
  const programme = Array.isArray(asked) ? asked[0] : asked;

  return <ContactPage programme={programme} />;
}
