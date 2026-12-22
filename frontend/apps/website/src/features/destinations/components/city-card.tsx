import { formatNumber, pickText, type Language } from '@tourpass/shared';
import { getLocale, getTranslations } from 'next-intl/server';

import { Photo } from '../../../core/media';
import { programmesHref } from '../../programmes';
import type { City } from '../api';
import { Link } from '@/i18n/navigation';
import styles from './city-card.module.css';

const TONES = [styles.tone1, styles.tone2, styles.tone3, styles.tone4, styles.tone5] as const;

/**
 * One city: a framed photograph, its name, and how much runs from it.
 *
 * Three of the ten have no photograph — the prototype names a file for Hurghada, Marsa Alam
 * and Bahariya that it never bundled — and those keep the tint and the word the prototype
 * prints in an empty slot. The frame reserves the same shape either way, so a grid of ten does
 * not reflow depending on which cities have a picture.
 *
 * `tone` rotates the five tints the prototype rotates, so a grid of ten does not read as one
 * colour. The caller passes the card's position rather than the card choosing at random: the
 * same city must wear the same tint every time the page is rendered, or the server's HTML and
 * the browser's would disagree.
 *
 * A city with nothing on sale still links to the filtered list, which then says so. The home
 * page leaves those out; the destinations page is where a visitor asked to see all of them.
 */
export async function CityCard({ city, tone }: { city: City; tone: number }) {
  const locale = (await getLocale()) as Language;
  const t = await getTranslations('destinations');

  // Three forms, not a number and a word joined at the call site. English needs two and Arabic
  // needs its own for one — the prototype prints "1 programmes", which is a defect in its copy
  // and not a rule to carry across.
  const count =
    city.programmeCount === 0
      ? t('none')
      : city.programmeCount === 1
        ? t('programmesOne')
        : t('programmesMany', { count: formatNumber(city.programmeCount, locale) });

  return (
    // The type filter is cleared by not being in the link at all, and the link is built by
    // the module that reads it back, so the two cannot drift apart.
    <Link href={programmesHref({ city: city.slug })} className={styles.card}>
      <span className={`${styles.frame} ${TONES[tone % TONES.length] ?? ''}`}>
        {city.photo ? (
          <Photo photo={city.photo} locale={locale} />
        ) : (
          <span className={styles.waiting} aria-hidden="true">
            {t('photo')}
          </span>
        )}
      </span>
      <h3 className={styles.name}>{pickText(city.name, locale)}</h3>
      <p className={styles.count}>{count}</p>
    </Link>
  );
}
