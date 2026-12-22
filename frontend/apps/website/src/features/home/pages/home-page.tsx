import { fetchCities, fetchPlaces } from '../../destinations';
import { fetchProgrammes } from '../../programmes';
import { fetchDeals } from '../api';
import { DealsSection } from '../sections/deals';
import { FeaturedSection } from '../sections/featured';
import { Hero } from '../sections/hero';
import { PlacesSection } from '../sections/places';
import { DestinationsStrip } from '../sections/strip';
import { How, Pillars, Stats, Testimonial, Why } from '../sections/text-sections';
import { TrustBar } from '../sections/trust';

/**
 * The home page: the prototype's eleven sections, in its order.
 *
 * Four of them read the database — featured programmes, the cities, the places and the deals
 * — and the other seven are text. All four requests are made at once rather than one after
 * another, so the page waits as long as the slowest and not as long as all of them.
 *
 * Order is fixed here for now. The prototype reads it from `site-layout.js`, which staff edit
 * in the admin; that arrives with `UC-S22`, and when it does this list is what it reorders.
 */
export async function HomePage({ currency }: { currency: string }) {
  const [featured, cities, places, offers] = await Promise.all([
    fetchProgrammes({ featured: true }, currency),
    fetchCities(),
    fetchPlaces(),
    fetchDeals(currency),
  ]);

  return (
    <>
      <Hero />
      <TrustBar />
      <DestinationsStrip cities={cities} />
      <PlacesSection places={places.slice(0, 4)} />
      <FeaturedSection programmes={featured.items} />
      <Pillars />
      <Why />
      <DealsSection offers={offers} />
      <Stats />
      <How />
      <Testimonial />
    </>
  );
}
