import { pickText, pickTextOrNull, type Language } from '@tourpass/shared';
import { getLocale, getTranslations } from 'next-intl/server';

import { Photo } from '../../../core/media';
import type { Place } from '../../destinations';
import { Section, SectionGrid } from './section';
import styles from './places.module.css';

/**
 * The sights, with how long to give each one.
 *
 * Both times are shown because they answer different questions: `openingHours` is when the
 * gate is open, `visitLength` is how long to allow once inside. The prototype shows both and
 * the seed had been storing neither.
 *
 * `visitLength` and `openingHours` are **free text in one language** — "3 hrs", "08:00–17:00" —
 * because the prototype writes them by hand per place and nothing computes with them. They are
 * shown as stored in both languages rather than translated here: inventing an Arabic rendering
 * of a string nobody has modelled would be a guess, and the column to hold one does not exist.
 */
export async function PlacesSection({ places }: { places: Place[] }) {
  if (places.length === 0) return null;

  const locale = (await getLocale()) as Language;
  const t = await getTranslations('home');

  return (
    <Section kicker={t('placesKicker')} title={t('placesTitle')}>
      <SectionGrid>
        {places.map((place) => {
          const kicker = pickTextOrNull(place.kicker, locale);
          const body = pickTextOrNull(place.body, locale);

          return (
            <article key={place.slug} className={styles.place}>
              <span className={styles.frame}>
                {place.photo ? <Photo photo={place.photo} locale={locale} /> : null}
              </span>
              {kicker ? <p className={styles.kicker}>{kicker}</p> : null}
              <h3 className={styles.name}>{pickText(place.name, locale)}</h3>
              <p className={styles.city}>{pickText(place.city.name, locale)}</p>
              {body ? <p className={styles.body}>{body}</p> : null}

              <dl className={styles.times}>
                {place.visitLength ? (
                  <div className={styles.time}>
                    <dt>{t('placesAllow')}</dt>
                    <dd>{place.visitLength}</dd>
                  </div>
                ) : null}
                {place.openingHours ? (
                  <div className={styles.time}>
                    <dt>{t('placesOpen')}</dt>
                    <dd>{place.openingHours}</dd>
                  </div>
                ) : null}
              </dl>
            </article>
          );
        })}
      </SectionGrid>
    </Section>
  );
}
