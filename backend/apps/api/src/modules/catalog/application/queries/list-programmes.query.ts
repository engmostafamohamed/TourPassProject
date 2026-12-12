import { Injectable } from '@nestjs/common';

import { PrismaService } from '../../../../platform/database/prisma.service.js';
import { visibleToVisitorsWhere } from '../../domain/visibility.js';

/** What a visitor may narrow the list by. Everything is optional; nothing defaults to a filter. */
export interface ProgrammeFilters {
  /** `classic`, `route` or `day`. */
  type?: string | undefined;
  /** A city slug: the programme visits it. */
  city?: string | undefined;
  /** Inclusive, in whole units of the listed currency — not minor units, which is what a URL carries. */
  minPrice?: number | undefined;
  maxPrice?: number | undefined;
  /** Inclusive, in nights. */
  minNights?: number | undefined;
  maxNights?: number | undefined;
  /** Title or blurb, in either language. */
  search?: string | undefined;
  featuredOnly?: boolean | undefined;
}

export interface ProgrammeListItem {
  slug: string;
  title: { en: string; ar: string };
  blurb: { en: string; ar: string } | null;
  type: string;
  cities: { slug: string; name: { en: string; ar: string } }[];
  days: number;
  nights: number;
  /** Minor units, with its currency beside it. The frontend never divides by 100 on its own. */
  priceFromMinor: number;
  currency: string;
  featured: boolean;
  /** Rounded to one decimal, or null when nobody has reviewed it — which the screen shows as "New". */
  rating: number | null;
  reviewCount: number;
}

export interface ProgrammeList {
  items: ProgrammeListItem[];
  /** How many match the filters, which is not how many were returned. */
  total: number;
}

/** A sensible page, and a ceiling a caller cannot raise by asking. */
const DEFAULT_LIMIT = 24;
const MAX_LIMIT = 60;

/**
 * The programmes a visitor can browse.
 *
 * Read-only and portal-agnostic: the website asks for it, and later the admin's preview will
 * too. What it does not do is decide a price — `priceFromMinor` is the stored base price, the
 * number the prototype calls `price from`. A real quote depends on dates, travellers and
 * add-ons, and lives behind the pricing engine (D17); putting a calculation here would be a
 * second one.
 */
@Injectable()
export class ListProgrammesQuery {
  constructor(private readonly prisma: PrismaService) {}

  async run(
    filters: ProgrammeFilters = {},
    page: { limit?: number; offset?: number } = {},
    now: Date = new Date(),
  ): Promise<ProgrammeList> {
    const take = Math.min(Math.max(page.limit ?? DEFAULT_LIMIT, 1), MAX_LIMIT);
    const skip = Math.max(page.offset ?? 0, 0);

    const where = { ...visibleToVisitorsWhere(now), ...filterClause(filters) };

    const [rows, total] = await Promise.all([
      this.prisma.programme.findMany({
        where,
        // Featured first, then the cheapest: the prototype's own order on /programs.
        orderBy: [{ featured: 'desc' }, { basePriceMinor: 'asc' }],
        take,
        skip,
        select: {
          slug: true,
          title: true,
          blurb: true,
          days: true,
          nights: true,
          basePriceMinor: true,
          currency: true,
          featured: true,
          type: { select: { code: true } },
          cities: {
            orderBy: { position: 'asc' },
            select: { city: { select: { slug: true, name: true } } },
          },
          // Hidden reviews are moderated away and must not move the average.
          reviews: { where: { hidden: false }, select: { rating: true } },
        },
      }),
      this.prisma.programme.count({ where }),
    ]);

    return { items: rows.map(toListItem), total };
  }
}

function filterClause(filters: ProgrammeFilters): Record<string, unknown> {
  const clause: Record<string, unknown> = {};

  if (filters.type) clause['type'] = { code: filters.type };
  if (filters.city) clause['cities'] = { some: { city: { slug: filters.city } } };
  if (filters.featuredOnly) clause['featured'] = true;

  const price = range(minorUnits(filters.minPrice), minorUnits(filters.maxPrice));
  if (price) clause['basePriceMinor'] = price;

  const nights = range(filters.minNights, filters.maxNights);
  if (nights) clause['nights'] = nights;

  if (filters.search) {
    const term = filters.search.trim();
    if (term) {
      // Both languages, because a visitor reading Arabic types Arabic. `title` and `blurb` are
      // jsonb { en, ar }, so each language is its own path.
      clause['OR'] = ['en', 'ar'].flatMap((lang) => [
        { title: { path: [lang], string_contains: term } },
        { blurb: { path: [lang], string_contains: term } },
      ]);
    }
  }

  return clause;
}

/** A URL carries whole dollars; the column holds cents. */
function minorUnits(amount: number | undefined): number | undefined {
  return amount === undefined ? undefined : Math.round(amount * 100);
}

function range(min: number | undefined, max: number | undefined): Record<string, number> | undefined {
  const clause: Record<string, number> = {};
  if (min !== undefined) clause['gte'] = min;
  if (max !== undefined) clause['lte'] = max;
  return Object.keys(clause).length > 0 ? clause : undefined;
}

type Row = {
  slug: string;
  title: unknown;
  blurb: unknown;
  days: number;
  nights: number;
  basePriceMinor: number;
  currency: string;
  featured: boolean;
  type: { code: string };
  cities: { city: { slug: string; name: unknown } }[];
  reviews: { rating: number }[];
};

function toListItem(row: Row): ProgrammeListItem {
  return {
    slug: row.slug,
    title: translated(row.title),
    blurb: row.blurb === null ? null : translated(row.blurb),
    type: row.type.code,
    cities: row.cities.map((link) => ({ slug: link.city.slug, name: translated(link.city.name) })),
    days: row.days,
    nights: row.nights,
    priceFromMinor: row.basePriceMinor,
    currency: row.currency,
    featured: row.featured,
    rating: averageRating(row.reviews),
    reviewCount: row.reviews.length,
  };
}

/** Translated text is `jsonb { en, ar }`; Prisma hands it back as `unknown`. */
function translated(value: unknown): { en: string; ar: string } {
  const text = (value ?? {}) as { en?: unknown; ar?: unknown };
  return {
    en: typeof text.en === 'string' ? text.en : '',
    ar: typeof text.ar === 'string' ? text.ar : '',
  };
}

/** One decimal, the way the prototype shows it. Null means "New", not zero stars. */
function averageRating(reviews: { rating: number }[]): number | null {
  if (reviews.length === 0) return null;
  const total = reviews.reduce((sum, review) => sum + review.rating, 0);
  return Math.round((total / reviews.length) * 10) / 10;
}
