import Link from 'next/link';

import type { City } from '../../destinations';
import * as copy from '../strings';
import { Section, SectionGrid } from './section';
import styles from './strip.module.css';

/**
 * The cities, each saying how much runs from it.
 *
 * Only cities with something to book: on the home page a card reading "0 programmes" is an
 * invitation to a dead end. The destinations page shows them all, which is where a visitor
 * has asked to see the whole map — the query returns every city and each screen decides.
 *
 * No photographs. `MediaAsset` cannot yet be attached to a city, so there is nothing in the
 * database to show; the card is drawn as the prototype draws one whose file is missing.
 */
export function DestinationsStrip({ cities }: { cities: City[] }) {
  const bookable = cities.filter((city) => city.programmeCount > 0);
  if (bookable.length === 0) return null;

  return (
    <Section kicker={copy.destinations.kicker} title={copy.destinations.title}>
      <SectionGrid>
        {bookable.map((city) => (
          <Link key={city.slug} href={`/programs?city=${city.slug}`} className={styles.city}>
            <span className={styles.frame} aria-hidden="true" />
            <h3 className={styles.name}>{city.name.en}</h3>
            <p className={styles.count}>
              {city.programmeCount} {copy.destinations.programmesIn}
            </p>
          </Link>
        ))}
      </SectionGrid>
    </Section>
  );
}
