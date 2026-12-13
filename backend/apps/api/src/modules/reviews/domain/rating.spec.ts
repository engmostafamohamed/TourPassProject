import { describe, expect, it } from 'vitest';

import { HIGHEST_RATING, LOWEST_RATING, NOT_RATED, ratingOf } from './rating.js';
import { visibleReviewsWhere } from './visible-reviews.js';

describe('ratingOf', () => {
  it('has no rating at all when nobody has reviewed the programme', () => {
    expect(ratingOf(null, 0)).toEqual(NOT_RATED);
    expect(ratingOf(0, 0)).toEqual(NOT_RATED);
  });

  it('shows a single review as itself', () => {
    expect(ratingOf(4, 1)).toEqual({ average: 4, count: 1 });
  });

  it('rounds to one decimal, the way the prototype prints it', () => {
    // 4 + 5 + 5 over three reviews is 4.666…
    expect(ratingOf(14 / 3, 3)).toEqual({ average: 4.7, count: 3 });
    // 4 + 4 + 5 is 4.333…
    expect(ratingOf(13 / 3, 3)).toEqual({ average: 4.3, count: 3 });
  });

  it('rounds a half up rather than away, so 4.65 reads 4.7', () => {
    expect(ratingOf(4.65, 20).average).toBe(4.7);
  });

  it('keeps a whole number whole: five fives are 5, not 5.0', () => {
    expect(ratingOf(5, 5)).toEqual({ average: 5, count: 5 });
  });

  it('treats a count that is not a count as no reviews', () => {
    // Defensive, not expected: the database cannot return a negative count. It can return a
    // null average, and that is the case worth being sure about.
    expect(ratingOf(4.8, -1)).toEqual(NOT_RATED);
    expect(ratingOf(undefined, 7)).toEqual(NOT_RATED);
  });
});

describe('visibleReviewsWhere', () => {
  it('leaves out what staff hid, and anything outside 1 to 5', () => {
    expect(visibleReviewsWhere()).toEqual({
      hidden: false,
      rating: { gte: LOWEST_RATING, lte: HIGHEST_RATING },
    });
  });
});
