import { Injectable } from '@nestjs/common';
import { DomainError } from '@tourpass/shared';

import { PrismaService } from '../../../../platform/database/prisma.service.js';
import { ProgrammeReviewsQuery, type ProgrammeReviews } from '../../../reviews/index.js';
import { visibleToVisitorsWhere } from '../../domain/visibility.js';

/**
 * The reviews on one programme's page, by its slug.
 *
 * Two modules, one answer: the catalogue owns slugs and decides whether a visitor may see this
 * programme at all, and the reviews module owns the reviews. Without this step the reviews
 * module would have to repeat "may a visitor see this programme", and a draft programme's
 * reviews would be readable at a guessable address while its page answered 404.
 */
@Injectable()
export class GetProgrammeReviewsQuery {
  constructor(
    private readonly prisma: PrismaService,
    private readonly reviews: ProgrammeReviewsQuery,
  ) {}

  async run(
    slug: string,
    page: { limit?: number; offset?: number } = {},
    now: Date = new Date(),
  ): Promise<ProgrammeReviews> {
    const programme = await this.prisma.programme.findFirst({
      where: { slug, ...visibleToVisitorsWhere(now) },
      select: { id: true },
    });

    // The same 404 the programme and its departures give, for the same reason: an unpublished
    // slug must not be distinguishable from one that never existed.
    if (!programme) throw new DomainError('NOT_FOUND', 'No such programme.', { slug });

    return this.reviews.run(programme.id, page);
  }
}
