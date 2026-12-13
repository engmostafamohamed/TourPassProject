import { Module } from '@nestjs/common';

import { ProgrammeRatingsQuery } from './application/queries/programme-ratings.query.js';
import { ProgrammeReviewsQuery } from './application/queries/programme-reviews.query.js';

/**
 * Reviews: the `reviews` table and every rule about it — what the public may read, how a
 * rating is averaged, and later the moderation the admin does.
 *
 * It imports nothing. A review belongs to a programme, but asking whether that programme may
 * be seen is the catalogue's question, so the catalogue resolves it and calls in here. That
 * direction is the only one the boundary allows: two modules that call each other are a cycle,
 * and `.dependency-cruiser.cjs` refuses it.
 */
@Module({
  providers: [ProgrammeRatingsQuery, ProgrammeReviewsQuery],
  exports: [ProgrammeRatingsQuery, ProgrammeReviewsQuery],
})
export class ReviewsModule {}
