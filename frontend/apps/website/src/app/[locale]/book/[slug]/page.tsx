import type { Metadata } from 'next';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import { notFound } from 'next/navigation';

import { currencyToShow, fetchSettings } from '@/core/lib/currency';
import { BookingPage, lockedAndDefault, openingGroup, seatsFor } from '@/features/booking';
import { fetchDepartures, fetchProgramme, fetchProgrammeAddons, fetchQuote } from '@/features/programmes';

/** Never indexed: a booking form is not a landing page, and it holds nothing to search for. */
export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const t = await getTranslations({ locale: (await params).locale, namespace: 'meta' });

  return { title: t('bookTitle'), robots: { index: false, follow: false } };
}

export default async function Page({ params }: { params: Promise<{ locale: string; slug: string }> }) {
  const { locale, slug } = await params;
  setRequestLocale(locale);

  // Everything below is asked for **with no currency**, so it comes back in the one the payment
  // is taken in (`D26`). The chosen currency is read only to decide whether to tell the visitor
  // the two differ. A quote agreed in one currency and charged in another is the one thing
  // `POST /quotes` refuses outright (`TP-369`), so a converted checkout would be a dead end.
  const shownCurrency = await currencyToShow(await fetchSettings());

  const programme = await fetchProgramme(slug);

  // A draft, an archived programme and a slug that never existed all land here, because the
  // API answers 404 to all three.
  if (!programme) notFound();

  // The departures are asked for twice, deliberately. The first call names no group and is
  // only there to read `limits`: the group the form opens on depends on the trip's own minimum.
  // The second asks which of those dates has room for that group. One call would mean guessing
  // a group before knowing what the trip allows and then correcting it in the browser, which is
  // a flash of the wrong availability on every first paint.
  const group = openingGroup((await fetchDepartures(slug)).limits);

  const [departures, addons] = await Promise.all([
    fetchDepartures(slug, seatsFor(group)),
    fetchProgrammeAddons(slug),
  ]);

  // Last, and on its own: the opening quote has to carry the add-ons the form opens with
  // picked, or the price on the first paint is not the price the form is showing.
  const quote = await fetchQuote(slug, { ...group, addons: lockedAndDefault(addons) });

  return (
    <BookingPage
      programme={programme}
      group={group}
      departures={departures}
      addons={addons}
      quote={quote}
      shownCurrency={shownCurrency}
    />
  );
}
