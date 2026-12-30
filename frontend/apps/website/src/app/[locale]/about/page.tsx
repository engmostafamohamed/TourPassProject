import type { Metadata } from 'next';
import { getTranslations, setRequestLocale } from 'next-intl/server';

import { ContentPageView } from '@/features/content';

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const t = await getTranslations({ locale: (await params).locale, namespace: 'meta' });
  return { title: t('aboutTitle'), description: t('aboutDescription') };
}

/*
 * `/about` \u2014 the written page, whose every word is a row in `cms_texts`.
 *
 * The tab's title comes from the message catalogue and not from the page, which is the one thing
 * on these routes that a publish does not change. It is deliberate: the catalogue holds the
 * site's interface, including what a tab and a search result say, and the alternative is a second
 * request for the page before the page itself is read. If the title has to follow a publish, it
 * follows the same route as the heading \u2014 that is a decision, not an oversight.
 */
export default async function Page({ params }: { params: Promise<{ locale: string }> }) {
  setRequestLocale((await params).locale);
  return <ContentPageView slug="about" />;
}
