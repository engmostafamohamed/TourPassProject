import type { Metadata } from 'next';
import { getTranslations, setRequestLocale } from 'next-intl/server';

import { DestinationsPage } from '@/features/destinations';

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const t = await getTranslations({ locale: (await params).locale, namespace: 'meta' });

  return { title: t('destinationsTitle'), description: t('destinationsDescription') };
}

/** `/destinations` — every city we operate in. Everything it shows is in the feature. */
export default async function Page({ params }: { params: Promise<{ locale: string }> }) {
  setRequestLocale((await params).locale);

  return <DestinationsPage />;
}
