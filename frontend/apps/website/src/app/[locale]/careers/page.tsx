import type { Metadata } from 'next';
import { getTranslations, setRequestLocale } from 'next-intl/server';

import { ContentPageView } from '@/features/content';

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const t = await getTranslations({ locale: (await params).locale, namespace: 'meta' });
  return { title: t('careersTitle'), description: t('careersDescription') };
}

/** `/careers` \u2014 the written page. See `about/page.tsx` for why the tab title is a catalogue key. */
export default async function Page({ params }: { params: Promise<{ locale: string }> }) {
  setRequestLocale((await params).locale);
  return <ContentPageView slug="careers" />;
}
