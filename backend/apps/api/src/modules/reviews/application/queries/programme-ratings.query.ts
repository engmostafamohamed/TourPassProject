import { Injectable } from '@nestjs/common';

import { PrismaService } from '../../../../platform/database/prisma.service.js';
import { NOT_RATED, ratingOf, type ProgrammeRating } from '../../domain/rating.js';
import { visibleReviewsWhere } from '../../domain/visible-reviews.js';

/**
 * How well a set of programmes is rated.
 *
 * Asked for a whole page of programmes at once, in one statement, because the alternative is a
 * query per card. The database does the averaging; the module decides what the number means.
 */
@Injectable()
export class ProgrammeRatingsQuery {
  constructor(private readonly prisma: PrismaService) {}

  /** Keyed by programme id. A programme with no visible reviews is simply absent. */
  async run(programmeIds: string[]): Promise<Map<string, ProgrammeRating>> {
    if (programmeIds.length === 0) return new Map();

    const groups = await this.prisma.review.groupBy({
      by: ['programmeId'],
      where: { programmeId: { in: programmeIds }, ...visibleReviewsWhere() },
      _avg: { rating: true },
      _count: true,
    });

    return new Map(groups.map((group) => [group.programmeId, ratingOf(group._avg.rating, group._count)]));
  }

  async forOne(programmeId: string): Promise<ProgrammeRating> {
    const ratings = await this.run([programmeId]);
    return ratings.get(programmeId) ?? NOT_RATED;
  }
}
