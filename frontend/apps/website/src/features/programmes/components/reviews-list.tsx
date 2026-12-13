import type { ProgrammeReviews } from '../api';
import styles from './reviews-list.module.css';

/**
 * "14 February 2027", in Cairo's day.
 *
 * The API sends the instant and the renderer picks the zone (D12). Africa/Cairo is named
 * rather than left to the reader's browser because this page renders on the server: the
 * reader's zone is not known here, and guessing it would date the same review differently in
 * the HTML and after hydration.
 */
function readableDay(instant: string): string {
  return new Intl.DateTimeFormat('en-GB', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    timeZone: 'Africa/Cairo',
  }).format(new Date(instant));
}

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
 */
export function ReviewsList({ reviews }: { reviews: ProgrammeReviews }) {
  if (reviews.total === 0) {
    return <p className={styles.none}>No reviews yet — this trip is new. Yours would be the first.</p>;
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
              <span className={styles.visuallyHidden}>{String(review.rating)} out of 5</span>
            </span>
            <span className={styles.author}>{review.author}</span>
            <time className={styles.when} dateTime={review.writtenAt}>
              {readableDay(review.writtenAt)}
            </time>
            {review.featured ? <span className={styles.featured}>Highlighted</span> : null}
          </div>

          {review.body ? <p className={styles.body}>{review.body}</p> : null}

          {review.reply ? (
            <p className={styles.reply}>
              <span className={styles.replyWho}>TourPass</span> {review.reply}
            </p>
          ) : null}
        </article>
      ))}

      {reviews.items.length < reviews.total ? (
        <p className={styles.more}>
          Showing {String(reviews.items.length)} of {String(reviews.total)} reviews.
        </p>
      ) : null}
    </div>
  );
}
