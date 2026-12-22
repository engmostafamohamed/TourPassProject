import type { Metadata } from 'next';
import { notFound } from 'next/navigation';

import { BookingPage, lockedAndDefault, openingGroup, seatsFor } from '@/features/booking';
import { fetchDepartures, fetchProgramme, fetchProgrammeAddons, fetchQuote } from '@/features/programmes';

/** Never indexed: a booking form is not a landing page, and it holds nothing to search for. */
export const metadata: Metadata = {
  title: 'Book your trip · TourPass',
  robots: { index: false, follow: false },
};

export default async function Page({ params }: { params: Promise<{ slug: string }> }) {
  const slug = (await params).slug;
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
    <BookingPage programme={programme} group={group} departures={departures} addons={addons} quote={quote} />
  );
}
