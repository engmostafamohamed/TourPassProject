import Link from 'next/link';

import type { ProgrammeListItem } from '../api';
import styles from './programme-card.module.css';

/** USD in whole dollars, which is how the prototype quotes it and how the API stores it. */
function money(minor: number, currency: string): string {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency,
    maximumFractionDigits: 0,
  }).format(minor / 100);
}

/** "4 days, 3 nights", or "Day trip" when there are none. */
function length(days: number, nights: number): string {
  if (nights === 0) return days === 1 ? 'Day trip' : `${String(days)} days`;
  return `${String(days)} days, ${String(nights)} nights`;
}

/**
 * One programme in the list: everything the acceptance criteria name — title, cities, length,
 * price from, and either a rating or a "New" badge.
 *
 * "New" rather than zero stars is deliberate and comes from the prototype: a programme nobody
 * has reviewed is not a programme rated nought.
 */
export function ProgrammeCard({ programme }: { programme: ProgrammeListItem }) {
  const cities = programme.cities.map((city) => city.name.en).join(' · ');

  return (
    <Link href={`/programs/${programme.slug}`} className={styles.card}>
      <div className={styles.top}>
        <h2 className={styles.title}>{programme.title.en}</h2>
        {programme.featured ? <span className={styles.featured}>Featured</span> : null}
      </div>

      {cities ? <p className={styles.cities}>{cities}</p> : null}

      <div className={styles.meta}>
        <span className={styles.price}>{money(programme.priceFromMinor, programme.currency)}</span>
        <span className={styles.from}>from, per person</span>
        <span className={styles.length}>{length(programme.days, programme.nights)}</span>

        {programme.rating === null ? (
          <span className={styles.new}>New</span>
        ) : (
          <span className={styles.rating}>
            {programme.rating.toFixed(1)}
            <span aria-hidden="true"> ★ </span>
            <span className={styles.from}>
              ({String(programme.reviewCount)} review{programme.reviewCount === 1 ? '' : 's'})
            </span>
          </span>
        )}
      </div>
    </Link>
  );
}
