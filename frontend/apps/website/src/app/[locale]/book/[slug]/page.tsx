import type { Metadata } from 'next';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import { notFound } from 'next/navigation';

import { currencyToShow, fetchSettings } from '@/core/lib/currency';
import {
  BookingPage,
  fetchWaitlistOffer,
  groupForOffer,
  lockedAndDefault,
  offerMessageKey,
  openingGroup,
  seatsFor,
  type WaitlistOffer,
} from '@/features/booking';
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

export default async function Page({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string; slug: string }>;
  /** `?offer=<token>` is the link in a waitlist email, and nothing else is read from here. */
  searchParams: Promise<{ offer?: string }>;
}) {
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
  const limits = (await fetchDepartures(slug)).limits;

  // A link from a waitlist email names the party the seats are being held for, so the form opens
  // on that rather than on the usual two adults — and on **that date**, which reads full to
  // anybody without the token (`UC-J03`). A token that opens no offer is not an error: the
  // visitor is told why in one line and can book like anybody else.
  const token = (await searchParams).offer ?? '';
  const asked = token === '' ? null : await fetchWaitlistOffer(token);
  const offer: WaitlistOffer | null = asked !== null && 'token' in asked ? asked : null;
  const offerRefused = asked !== null && !('token' in asked) ? offerMessageKey(asked.code) : null;

  const group = offer === null ? openingGroup(limits) : groupForOffer(offer.seats, limits);

  const [departures, addons] = await Promise.all([
    fetchDepartures(slug, seatsFor(group)),
    fetchProgrammeAddons(slug),
  ]);

  // Last, and on its own: the opening quote has to carry the add-ons the form opens with
  // picked, or the price on the first paint is not the price the form is showing. With an offer
  // it carries the date too, because the form opens on it: a quote taken without the date would
  // be the price of a trip with no departure chosen, and the first paint would show one total
  // and the first interaction another.
  const quote = await fetchQuote(slug, {
    ...group,
    ...(offer === null ? {} : { date: offer.date }),
    addons: lockedAndDefault(addons),
  });

  return (
    <BookingPage
      programme={programme}
      group={group}
      departures={departures}
      addons={addons}
      quote={quote}
      shownCurrency={shownCurrency}
      offer={offer}
      offerRefused={offerRefused}
    />
  );
}
