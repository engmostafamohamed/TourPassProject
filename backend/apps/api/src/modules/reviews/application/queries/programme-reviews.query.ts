import { Injectable } from '@nestjs/common';

import { PrismaService } from '../../../../platform/database/prisma.service.js';
import { type ProgrammeRating } from '../../domain/rating.js';
import { visibleReviewsWhere } from '../../domain/visible-reviews.js';
import { ProgrammeRatingsQuery } from './programme-ratings.query.js';

export interface ProgrammeReview {
  id: string;
  rating: number;
  /** What the traveller wrote. Null for a rating left without words. */
  body: string | null;
  /** The company's public answer, when it has given one. */
  reply: string | null;
  featured: boolean;
  /**
   * The traveller's first name, and nothing more.
   *
   * A public page has no need of a surname, and a review is personal data under Law 151 of
   * 2020: the less of it a page carries, the less there is to leak.
   */
  author: string;
  /**
   * When it was written, as an instant in UTC.
   *
   * Not a day: a day is the renderer's answer, and the renderer knows which time zone it is
   * writing for (D12). Cutting the date out of the UTC timestamp here would date a review
   * written at one in the morning in Cairo to the day before.
   */
  writtenAt: string;
}

export interface ProgrammeReviews {
  items: ProgrammeReview[];
  /** How many visible reviews the programme has, which is not how many were returned. */
  total: number;
  /** The same average the card and the page header show, so the two can never disagree. */
  rating: ProgrammeRating;
}

/** Enough to read without a wall of text, and a ceiling a caller cannot raise by asking. */
const DEFAULT_LIMIT = 10;
const MAX_LIMIT = 50;

/**
 * What travellers said about one programme.
 *
 * Takes a programme id, not a slug: whether a visitor may see that programme is the
 * catalogue's rule, and this module asking the same question a second way is how a draft
 * programme's reviews end up on a public page.
 */
@Injectable()
export class ProgrammeReviewsQuery {
  constructor(
    private readonly prisma: PrismaService,
    private readonly ratings: ProgrammeRatingsQuery,
  ) {}

  async run(programmeId: string, page: { limit?: number; offset?: number } = {}): Promise<ProgrammeReviews> {
    const take = Math.min(Math.max(page.limit ?? DEFAULT_LIMIT, 1), MAX_LIMIT);
    const skip = Math.max(page.offset ?? 0, 0);
    const where = { programmeId, ...visibleReviewsWhere() };

    const [rows, total, rating] = await Promise.all([
      this.prisma.review.findMany({
        where,
        // Featured first, then the newest: a review staff chose to put forward leads, and after
        // that the most recent trip is the one worth reading about.
        orderBy: [{ featured: 'desc' }, { createdAt: 'desc' }],
        take,
        skip,
        select: {
          id: true,
          rating: true,
          body: true,
          reply: true,
          featured: true,
          createdAt: true,
          customer: { select: { firstName: true } },
        },
      }),
      this.prisma.review.count({ where }),
      this.ratings.forOne(programmeId),
    ]);

    return { items: rows.map(toReview), total, rating };
  }
}

type Row = {
  id: string;
  rating: number;
  body: string | null;
  reply: string | null;
  featured: boolean;
  createdAt: Date;
  customer: { firstName: string };
};

function toReview(row: Row): ProgrammeReview {
  return {
    id: row.id,
    rating: row.rating,
    body: words(row.body),
    reply: words(row.reply),
    featured: row.featured,
    author: row.customer.firstName,
    writtenAt: row.createdAt.toISOString(),
  };
}

/**
 * Text, or nothing at all.
 *
 * The seed carries `""` for a review nobody answered, and an empty string is a second way of
 * saying null that every reader of this endpoint would have to know about. One of them is
 * enough, and it is the one that cannot be rendered by accident.
 */
function words(text: string | null): string | null {
  const trimmed = (text ?? '').trim();
  return trimmed === '' ? null : trimmed;
}
