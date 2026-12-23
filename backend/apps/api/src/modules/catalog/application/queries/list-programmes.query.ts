import { Injectable } from '@nestjs/common';
import { LANGUAGES } from '@tourpass/shared';

import { PrismaService } from '../../../../platform/database/prisma.service.js';
import { NOT_RATED, ProgrammeRatingsQuery, type ProgrammeRating } from '../../../reviews/index.js';
import { convertMinor, toUsdMinor, US_DOLLAR, type Currency } from '../../../settings/index.js';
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
  /** The code, e.g. `package`. A row in `programme_types`, not an enum. */
  type: string;
  /** What to call that type on a screen, in both languages. */
  typeName: { en: string; ar: string };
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
  constructor(
    private readonly prisma: PrismaService,
    private readonly ratings: ProgrammeRatingsQuery,
  ) {}

  /**
   * `currency` is what the prices come back in, and what the price filters are read as.
   *
   * Both halves matter. Converting the prices and not the bounds would make "up to 10,000" mean
   * ten thousand *dollars* to somebody reading pounds, which is every trip we sell.
   */
  async run(
    filters: ProgrammeFilters = {},
    page: { limit?: number; offset?: number } = {},
    now: Date = new Date(),
    currency: Currency = US_DOLLAR,
  ): Promise<ProgrammeList> {
    const take = Math.min(Math.max(page.limit ?? DEFAULT_LIMIT, 1), MAX_LIMIT);
    const skip = Math.max(page.offset ?? 0, 0);

    const where = { ...visibleToVisitorsWhere(now), ...filterClause(filters, currency) };

    const [rows, total] = await Promise.all([
      this.prisma.programme.findMany({
        where,
        // Featured first, then the cheapest: the prototype's own order on /programs.
        orderBy: [{ featured: 'desc' }, { basePriceMinor: 'asc' }],
        take,
        skip,
        select: {
          id: true,
          slug: true,
          title: true,
          blurb: true,
          days: true,
          nights: true,
          basePriceMinor: true,
          currency: true,
          featured: true,
          type: { select: { code: true, name: true } },
          cities: {
            orderBy: { position: 'asc' },
            select: { city: { select: { slug: true, name: true } } },
          },
        },
      }),
      this.prisma.programme.count({ where }),
    ]);

    // One statement for the whole page's ratings, after the page is known. Asking per
    // programme would be twenty-four more round trips for one number each.
    const ratings = await this.ratings.run(rows.map((row) => row.id));

    return {
      items: rows.map((row) => toListItem(row, ratings.get(row.id) ?? NOT_RATED, currency)),
      total,
    };
  }
}

function filterClause(filters: ProgrammeFilters, currency: Currency): Record<string, unknown> {
  const clause: Record<string, unknown> = {};

  if (filters.type) clause['type'] = { code: filters.type };
  if (filters.city) clause['cities'] = { some: { city: { slug: filters.city } } };
  if (filters.featuredOnly) clause['featured'] = true;

  // The bounds arrive in whatever the visitor is reading, and `basePriceMinor` is stored in
  // dollars (D26), so they are converted back before they reach the database.
  const price = range(inUsd(filters.minPrice, currency), inUsd(filters.maxPrice, currency));
  if (price) clause['basePriceMinor'] = price;

  const nights = range(filters.minNights, filters.maxNights);
  if (nights) clause['nights'] = nights;

  if (filters.search) {
    const term = filters.search.trim();
    if (term) {
      // Both languages, because a visitor reading Arabic types Arabic. `title` and `blurb` are
      // jsonb { en, ar }, so each language is its own path.
      clause['OR'] = LANGUAGES.flatMap((lang) => [
        { title: { path: [lang], string_contains: term } },
        { blurb: { path: [lang], string_contains: term } },
      ]);
    }
  }

  return clause;
}

/**
 * A bound from the URL, as the column holds it: whole units of what the visitor reads, to
 * dollar cents.
 *
 * Two steps, and the second is the one that is easy to forget. A URL carries whole units and
 * the column holds minor ones; and the visitor's units are their currency's, while the column
 * is dollars. Somebody reading pounds who asks for "up to 10,000" means about $206, not
 * $10,000 — which would be every trip in the catalogue and a filter that looks broken.
 */
function inUsd(amount: number | undefined, currency: Currency): number | undefined {
  return amount === undefined ? undefined : toUsdMinor(Math.round(amount * 100), currency);
}

function range(min: number | undefined, max: number | undefined): Record<string, number> | undefined {
  const clause: Record<string, number> = {};
  if (min !== undefined) clause['gte'] = min;
  if (max !== undefined) clause['lte'] = max;
  return Object.keys(clause).length > 0 ? clause : undefined;
}

type Row = {
  id: string;
  slug: string;
  title: unknown;
  blurb: unknown;
  days: number;
  nights: number;
  basePriceMinor: number;
  currency: string;
  featured: boolean;
  type: { code: string; name: unknown };
  cities: { city: { slug: string; name: unknown } }[];
};

function toListItem(row: Row, rating: ProgrammeRating, currency: Currency): ProgrammeListItem {
  return {
    slug: row.slug,
    title: translated(row.title),
    blurb: row.blurb === null ? null : translated(row.blurb),
    type: row.type.code,
    typeName: translated(row.type.name),
    cities: row.cities.map((link) => ({ slug: link.city.slug, name: translated(link.city.name) })),
    days: row.days,
    nights: row.nights,
    // Every programme is priced in dollars (D26), so this is a conversion out of one.
    priceFromMinor: convertMinor(row.basePriceMinor, currency),
    currency: currency.code,
    featured: row.featured,
    rating: rating.average,
    reviewCount: rating.count,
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
