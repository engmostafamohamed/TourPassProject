import { formatCairoDay, formatNumber, formatRating, type Language } from '@tourpass/shared';
import { getLocale, getTranslations } from 'next-intl/server';

import type { ProgrammeReviews } from '../api';
import styles from './reviews-list.module.css';

/** "4.3 out of 5" for a screen reader; the stars beside it are decoration. */
function stars(rating: number): string {
  return '★★★★★'.slice(0, Math.round(rating));
}

/**
 * What travellers said.
 *
 * Featured reviews lead, which the API decides — the order is a business rule (staff choose
 * what to put forward) and not something a page should re-sort. A hidden review never arrives
 * here at all.
 *
 * A programme nobody has reviewed says so plainly instead of showing an empty list: the
 * header already carries a "New" badge, and this is the sentence that explains it.
 *
 * **A review's own words are not translated.** They are what one person wrote, in whatever
 * language they wrote it; rendering a machine translation of somebody's testimony beside their
 * name would be putting words in their mouth. The chrome around them follows the page.
 */
export async function ReviewsList({ reviews }: { reviews: ProgrammeReviews }) {
  const locale = (await getLocale()) as Language;
  const t = await getTranslations('programmes');

  if (reviews.total === 0) {
    return <p className={styles.none}>{t('reviewsNone')}</p>;
  }

  return (
    <div className={styles.list}>
      {reviews.items.map((review) => (
        <article key={review.id} className={styles.review}>
          <div className={styles.head}>
            <span className={styles.score}>
              <span aria-hidden="true" className={styles.stars}>
                {stars(review.rating)}
              </span>
              <span className={styles.visuallyHidden}>
                {t('outOfFive', { rating: formatRating(review.rating, locale) })}
              </span>
            </span>
            <span className={styles.author}>{review.author}</span>
            <time className={styles.when} dateTime={review.writtenAt}>
              {formatCairoDay(review.writtenAt, locale)}
            </time>
            {review.featured ? <span className={styles.featured}>{t('highlighted')}</span> : null}
          </div>

          {review.body ? <p className={styles.body}>{review.body}</p> : null}

          {review.reply ? (
            <p className={styles.reply}>
              <span className={styles.replyWho}>{t('replyFrom')}</span> {review.reply}
            </p>
          ) : null}
        </article>
      ))}

      {reviews.items.length < reviews.total ? (
        <p className={styles.more}>
          {t('showingOf', {
            shown: formatNumber(reviews.items.length, locale),
            total: formatNumber(reviews.total, locale),
          })}
        </p>
      ) : null}
    </div>
  );
}
