import { Injectable } from '@nestjs/common';
import { DomainError } from '@tourpass/shared';

import { PrismaService } from '../../../../platform/database/prisma.service.js';
import { ProgrammeRatingsQuery } from '../../../reviews/index.js';
import { convertMinor, US_DOLLAR, type Currency } from '../../../settings/index.js';
import { bookingTermsOf, type BookingTerms } from '../../domain/booking-terms.js';
import { visibleToVisitorsWhere } from '../../domain/visibility.js';

export interface ProgrammeDay {
  dayNo: number;
  title: { en: string; ar: string };
  body: { en: string; ar: string } | null;
}

export interface ProgrammeDetail {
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
  priceFromMinor: number;
  currency: string;
  featured: boolean;
  rating: number | null;
  reviewCount: number;

  highlights: string[];
  includes: string[];
  /** Empty for every seeded programme: the prototype's data has no "not included" list. */
  excludes: string[];
  itinerary: ProgrammeDay[];
  guide: { name: string; languages: string[]; rating: number | null } | null;
  terms: BookingTerms;
  /**
   * Empty for every seeded programme: `TP-89` imported no media, so the page leaves the gallery
   * out rather than showing an empty frame. `storageKey` is the object key in the bucket; the
   * URL that serves it is built by the storage layer, which is not built yet either.
   */
  gallery: { storageKey: string; alt: { en: string; ar: string } | null }[];
  /** What the share card says. Falls back to the programme's own words when SEO is unset. */
  seo: { title: { en: string; ar: string }; description: { en: string; ar: string } };
}

/**
 * One programme, as a visitor sees it.
 *
 * Throws `NOT_FOUND` for a slug that does not exist **and** for one that exists but is a draft,
 * archived or scheduled for later — the same answer on purpose. A different answer for "exists
 * but unpublished" tells anyone who asks which slugs are being prepared.
 */
@Injectable()
export class GetProgrammeQuery {
  constructor(
    private readonly prisma: PrismaService,
    private readonly ratings: ProgrammeRatingsQuery,
  ) {}

  /** `currency` is what the price comes back in. Every programme is priced in dollars (D26). */
  async run(slug: string, now: Date = new Date(), currency: Currency = US_DOLLAR): Promise<ProgrammeDetail> {
    const row = await this.prisma.programme.findFirst({
      where: { slug, ...visibleToVisitorsWhere(now) },
      select: {
        // The id is not in the answer: it is what the reviews module needs to be asked about.
        id: true,
        slug: true,
        title: true,
        blurb: true,
        days: true,
        nights: true,
        basePriceMinor: true,
        currency: true,
        featured: true,
        highlights: true,
        includes: true,
        excludes: true,
        depositPct: true,
        balanceDueDays: true,
        policy: true,
        seo: true,
        type: { select: { code: true, name: true } },
        cities: {
          orderBy: { position: 'asc' },
          select: { city: { select: { slug: true, name: true } } },
        },
        itinerary: {
          orderBy: { dayNo: 'asc' },
          select: { dayNo: true, title: true, body: true },
        },
        defaultGuide: { select: { name: true, languages: true, rating: true } },
        media: {
          orderBy: { position: 'asc' },
          select: { media: { select: { storageKey: true, alt: true } } },
        },
      },
    });

    if (!row) {
      throw new DomainError('NOT_FOUND', 'No such programme.', { slug });
    }

    const rating = await this.ratings.forOne(row.id);

    const title = translated(row.title);
    const blurb = row.blurb === null ? null : translated(row.blurb);
    const seo = (row.seo ?? {}) as { title?: unknown; description?: unknown };

    return {
      slug: row.slug,
      title,
      blurb,
      type: row.type.code,
      typeName: translated(row.type.name),
      cities: row.cities.map((link) => ({
        slug: link.city.slug,
        name: translated(link.city.name),
      })),
      days: row.days,
      nights: row.nights,
      priceFromMinor: convertMinor(row.basePriceMinor, currency),
      currency: currency.code,
      featured: row.featured,
      rating: rating.average,
      reviewCount: rating.count,

      highlights: stringList(row.highlights),
      includes: stringList(row.includes),
      excludes: stringList(row.excludes),
      itinerary: row.itinerary.map((day) => ({
        dayNo: day.dayNo,
        title: translated(day.title),
        body: day.body === null ? null : translated(day.body),
      })),
      guide: row.defaultGuide
        ? {
            name: row.defaultGuide.name,
            languages: stringList(row.defaultGuide.languages),
            rating: row.defaultGuide.rating === null ? null : Number(row.defaultGuide.rating),
          }
        : null,
      terms: bookingTermsOf(row),
      gallery: row.media.map((item) => ({
        storageKey: item.media.storageKey,
        alt: item.media.alt === null ? null : translated(item.media.alt),
      })),

      // No programme in the seed has SEO text. Falling back to the title and blurb is what the
      // prototype does, and is better than a share card that says "TourPass" for every trip.
      seo: {
        title: hasText(seo.title) ? translated(seo.title) : title,
        description: hasText(seo.description) ? translated(seo.description) : (blurb ?? title),
      },
    };
  }
}

function translated(value: unknown): { en: string; ar: string } {
  const text = (value ?? {}) as { en?: unknown; ar?: unknown };
  return {
    en: typeof text.en === 'string' ? text.en : '',
    ar: typeof text.ar === 'string' ? text.ar : '',
  };
}

/** True when a translated field actually says something in at least one language. */
function hasText(value: unknown): boolean {
  const text = translated(value);
  return text.en.trim() !== '' || text.ar.trim() !== '';
}

/** A jsonb array of strings, with anything that is not a string dropped. */
function stringList(value: unknown): string[] {
  return Array.isArray(value) ? value.filter((item): item is string => typeof item === 'string') : [];
}
