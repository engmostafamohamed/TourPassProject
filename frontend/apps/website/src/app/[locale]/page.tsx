import { setRequestLocale } from 'next-intl/server';

import { currencyToShow, fetchSettings } from '@/core/lib/currency';
import { HomePage } from '@/features/home';

/** `/` — the home page. Everything it shows is in the feature; this is only the route. */
export default async function Page({ params }: { params: Promise<{ locale: string }> }) {
  setRequestLocale((await params).locale);

  const settings = await fetchSettings();

  return <HomePage currency={await currencyToShow(settings)} />;
}
