import { Photo } from '../../../core/media';
import type { Place } from '../../destinations';
import * as copy from '../strings';
import { Section, SectionGrid } from './section';
import styles from './places.module.css';

/**
 * The sights, with how long to give each one.
 *
 * Both times are shown because they answer different questions: `openingHours` is when the
 * gate is open, `visitLength` is how long to allow once inside. The prototype shows both and
 * the seed had been storing neither.
 */
export function PlacesSection({ places }: { places: Place[] }) {
  if (places.length === 0) return null;

  return (
    <Section kicker={copy.places.kicker} title={copy.places.title}>
      <SectionGrid>
        {places.map((place) => (
          <article key={place.slug} className={styles.place}>
            <span className={styles.frame}>{place.photo ? <Photo photo={place.photo} /> : null}</span>
            {place.kicker ? <p className={styles.kicker}>{place.kicker.en}</p> : null}
            <h3 className={styles.name}>{place.name.en}</h3>
            <p className={styles.city}>{place.city.name.en}</p>
            {place.body ? <p className={styles.body}>{place.body.en}</p> : null}

            <dl className={styles.times}>
              {place.visitLength ? (
                <div className={styles.time}>
                  <dt>Allow</dt>
                  <dd>{place.visitLength}</dd>
                </div>
              ) : null}
              {place.openingHours ? (
                <div className={styles.time}>
                  <dt>Open</dt>
                  <dd>{place.openingHours}</dd>
                </div>
              ) : null}
            </dl>
          </article>
        ))}
      </SectionGrid>
    </Section>
  );
}
