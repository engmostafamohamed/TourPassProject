/**
 * What a programme's rating is, and when it has none.
 *
 * One rule in one place: the two catalogue queries each had their own copy of this arithmetic
 * before `TP-37`, and a rating that reads 4.7 on the card and 4.65 on the page is the kind of
 * difference nobody reports and everybody notices.
 */

export interface ProgrammeRating {
  /** Rounded to one decimal, as the prototype shows it. Null means "New", not nought stars. */
  average: number | null;
  /** How many visible reviews the average is made of. */
  count: number;
}

/** A programme nobody has reviewed. The screen shows a "New" badge in place of a rating. */
export const NOT_RATED: ProgrammeRating = { average: null, count: 0 };

/** The only values a review may carry. Anything else is not an opinion, it is bad data. */
export const LOWEST_RATING = 1;
export const HIGHEST_RATING = 5;

/**
 * The rating a page shows, from the average and the count of the visible reviews.
 *
 * Takes the two numbers the database already computed rather than the rows: a programme with
 * six hundred reviews should not send six hundred of them across the wire to be averaged.
 */
export function ratingOf(average: number | null | undefined, count: number): ProgrammeRating {
  if (count <= 0 || average === null || average === undefined) return NOT_RATED;
  return { average: Math.round(average * 10) / 10, count };
}
