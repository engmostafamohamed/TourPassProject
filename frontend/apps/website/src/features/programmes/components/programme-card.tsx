import { formatMoney, formatNumber, formatRating, pickText, type Language } from '@tourpass/shared';
import { getLocale, getTranslations } from 'next-intl/server';

import type { ProgrammeListItem } from '../api';
import { programmeLength } from '../length';
import { Link } from '@/i18n/navigation';
import styles from './programme-card.module.css';

/**
 * One programme in the list: everything the acceptance criteria name — title, cities, length,
 * price from, and either a rating or a "New" badge.
 *
 * "New" rather than zero stars is deliberate and comes from the prototype: a programme nobody
 * has reviewed is not a programme rated nought.
 *
 * Since `TP-39` the card reads whichever language the page is in — the title and the city names
 * out of the API's `{ en, ar }` columns, the price in the visitor's digits, and the length and
 * the review count as whole messages rather than a number with a word glued to it. Arabic
 * pluralises differently from English and neither language's rule survives string concatenation.
 */
export async function ProgrammeCard({ programme }: { programme: ProgrammeListItem }) {
  const locale = (await getLocale()) as Language;
  const t = await getTranslations('programmes');

  const cities = programme.cities.map((city) => pickText(city.name, locale)).join(' · ');
  const length = programmeLength(programme.days, programme.nights, locale, t);

  return (
    <Link href={`/programs/${programme.slug}`} className={styles.card}>
      <div className={styles.top}>
        <h2 className={styles.title}>{pickText(programme.title, locale)}</h2>
        {programme.featured ? <span className={styles.featured}>{t('featured')}</span> : null}
      </div>

      {cities ? <p className={styles.cities}>{cities}</p> : null}

      <div className={styles.meta}>
        <span className={styles.price}>
          {formatMoney(programme.priceFromMinor, programme.currency, locale)}
        </span>
        <span className={styles.from}>{t('fromPerPerson')}</span>
        <span className={styles.length}>{length}</span>

        {programme.rating === null ? (
          <span className={styles.new}>{t('new')}</span>
        ) : (
          <span className={styles.rating}>
            {formatRating(programme.rating, locale)}
            <span aria-hidden="true"> ★ </span>
            <span className={styles.from}>
              {programme.reviewCount === 1
                ? t('reviewsOne')
                : t('reviewsMany', { count: formatNumber(programme.reviewCount, locale) })}
            </span>
          </span>
        )}
      </div>
    </Link>
  );
}
