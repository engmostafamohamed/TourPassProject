import { HIGHEST_RATING, LOWEST_RATING } from './rating.js';

/**
 * Which reviews the public may read.
 *
 * Two conditions, and the second one is the prototype's: `design/tour-data.js` skips any review
 * whose rating is not above nought before averaging. Ours is a range rather than a clamp,
 * because a rating outside 1–5 is a row that should never have been written — the write path
 * refuses it — and silently bending it to 5 would hide the bug that created it.
 */
export function visibleReviewsWhere(): {
  hidden: false;
  rating: { gte: number; lte: number };
} {
  return { hidden: false, rating: { gte: LOWEST_RATING, lte: HIGHEST_RATING } };
}
