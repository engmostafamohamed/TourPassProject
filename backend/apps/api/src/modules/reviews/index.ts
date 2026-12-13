/** Everything outside this module may use, and nothing else. */
export { ReviewsModule } from './reviews.module.js';
export { ProgrammeRatingsQuery } from './application/queries/programme-ratings.query.js';
export {
  ProgrammeReviewsQuery,
  type ProgrammeReview,
  type ProgrammeReviews,
} from './application/queries/programme-reviews.query.js';
export { NOT_RATED, ratingOf, type ProgrammeRating } from './domain/rating.js';
