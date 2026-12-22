import { getTranslations } from 'next-intl/server';

import { CityCard, type City } from '../../destinations';
import { Section, SectionGrid } from './section';

/**
 * The cities, each saying how much runs from it.
 *
 * Only cities with something to book: on the home page a card reading "nothing on sale today"
 * is an invitation to a dead end. `/destinations` shows them all, which is where a visitor has
 * asked to see the whole map — the query returns every city and each screen decides.
 *
 * The card itself belongs to `features/destinations`, which is where cities live; this section
 * chooses which of them to draw and in what order the tints run.
 */
export async function DestinationsStrip({ cities }: { cities: City[] }) {
  const t = await getTranslations('home');
  const bookable = cities.filter((city) => city.programmeCount > 0);
  if (bookable.length === 0) return null;

  return (
    <Section kicker={t('destinationsKicker')} title={t('destinationsTitle')}>
      <SectionGrid>
        {bookable.map((city, i) => (
          <CityCard key={city.slug} city={city} tone={i} />
        ))}
      </SectionGrid>
    </Section>
  );
}
