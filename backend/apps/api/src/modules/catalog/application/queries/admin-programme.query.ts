import { Injectable } from '@nestjs/common';
import { DomainError, translatedOf } from '@tourpass/shared';

import { PrismaService } from '../../../../platform/database/prisma.service.js';
import { StorageClient } from '../../../../platform/storage/index.js';
import { CompanyTermsQuery, type PaymentTerms } from '../../../settings/index.js';
import type { DayLengthUnit } from '../../domain/itinerary.js';
import { policyOf, type ProgrammePolicy } from '../../domain/policies.js';
import type { ProgrammeStatus } from '../../domain/programme.js';
import { isVisibleToVisitors } from '../../domain/visibility.js';

/**
 * One programme as the editor sees it, and the list behind it.
 *
 * **These exist because the public reads cannot be used here.** `ListProgrammesQuery` and
 * `GetProgrammeQuery` both filter by `visibleToVisitorsWhere`, which is the rule that keeps a
 * draft off the website — so the one person who must see a draft, the person writing it, is the
 * one person those queries will not answer about. Reusing them with the filter made optional
 * would put "may this be hidden?" into a query the website calls, which is exactly the kind of
 * flag that is eventually passed wrongly.
 *
 * What they return is **the editor's form**, not the website's card: no rating, no review count
 * and no converted price. A rating is made of reviews and belongs on the page that shows
 * reviews; a converted price would be this screen deciding money. And nothing here carries a
 * cost — the `#45` review found the public quote publishing TourPass's margin on every add-on,
 * and the admin's read is the one place a cost field would be legitimate, which is exactly why
 * the shape names its fields rather than passing a row through.
 *
 * **`TP-56` added the itinerary, the policy and the photographs**, so one request fills the whole
 * editor and each tab saves its own part back. Three further reads would have been three
 * round-trips for one screen, and a version each — and the version belongs to the programme, not
 * to a tab, so the tabs have to have been loaded together for it to mean anything.
 */

/** A programme on the admin's list. Enough to find one, and no more. */
export interface AdminProgrammeListItem {
  id: string;
  slug: string;
  title: { en: string; ar: string };
  status: ProgrammeStatus;
  /** The type's code — `package`, `route`, `day`. */
  type: string;
  days: number;
  nights: number;
  basePriceMinor: number;
  currency: string;
  featured: boolean;
  /** The same answer the website would give about this row, so the list can say so out loud. */
  liveOnSite: boolean;
  /**
   * When a `scheduled` programme goes live, and null for every other status.
   *
   * Published as well as used, since `TP-59`: `liveOnSite` answers *whether* and this answers
   * *when*, and the publish panel has to be able to say "goes live on Friday at nine" and to put
   * that time back into its own control when somebody reopens it.
   */
  publishAt: Date | null;
  version: number;
  updatedAt: Date;
}

/** One day of the plan, as the editor loads it (`UC-S03`, criterion 1). */
export interface AdminProgrammeDay {
  dayNo: number;
  title: { en: string; ar: string };
  body: { en: string; ar: string } | null;
  whyWorthIt: { en: string; ar: string } | null;
  thingsToDo: { en: string[]; ar: string[] };
  /** A place, by slug, or null. The language-neutral half of a day. */
  placeSlug: string | null;
  startTime: string | null;
  length: number | null;
  lengthUnit: DayLengthUnit | null;
}

/** One photograph on the programme (`UC-S03`, criterion 2). */
export interface AdminProgrammePhoto {
  mediaId: string;
  /**
   * The whole address, built from `STORAGE_PUBLIC_URL`, never a bare key.
   *
   * `TP-452`'s ruling, and null here when no bucket is configured — CI runs that way, and the
   * editor has to be able to list a photograph it cannot show rather than failing to load.
   */
  url: string | null;
  alt: { en: string; ar: string } | null;
  caption: { en: string; ar: string } | null;
  width: number | null;
  height: number | null;
}

/** One programme, as the editor loads it. */
export interface AdminProgramme extends AdminProgrammeListItem {
  category: 'economy' | 'standard' | 'luxury';
  blurb: { en: string; ar: string } | null;
  highlights: { en: string[]; ar: string[] };
  includes: { en: string[]; ar: string[] };
  excludes: { en: string[]; ar: string[] };
  /**
   * The programme's own payment terms, each null where it follows the company's (`D72`).
   *
   * Published as they are stored rather than resolved, because the editor has to be able to
   * tell *"20 %, because that is what this programme charges"* from *"20 %, because that is
   * what the company charges"* — a resolved figure makes the second indistinguishable from the
   * first and turns every empty field into an override the next person cannot undo.
   */
  depositPct: number | null;
  balanceDueDays: number | null;
  reminderDays: number | null;
  /** What those three fall back to today, so the form can show them as placeholders. */
  companyTerms: PaymentTerms;
  /** City slugs in the order they are visited, which is part of what the programme is. */
  cities: string[];
  /** The plan, day 1 first. Empty on a programme nobody has written one for yet. */
  itinerary: AdminProgrammeDay[];
  /** Never the raw column: read through `policyOf`, so an unsaved programme opens on the default. */
  policy: ProgrammePolicy;
  photos: AdminProgrammePhoto[];
}

const LIST_COLUMNS = {
  id: true,
  slug: true,
  title: true,
  status: true,
  days: true,
  nights: true,
  basePriceMinor: true,
  currency: true,
  featured: true,
  publishAt: true,
  version: true,
  updatedAt: true,
  type: { select: { code: true } },
} as const;

@Injectable()
export class AdminProgrammeListQuery {
  constructor(private readonly prisma: PrismaService) {}

  /**
   * Every programme, whatever its status, newest change first.
   *
   * Not paged, and that is a measurement rather than an omission: the catalogue is twelve
   * programmes, and a tour operator with a thousand is a different business. `TP-62` is the
   * screen that manages the catalogue at large, and the day this list is slow it gets the same
   * cursor `audit-log.query.ts` uses, which is a page of its own work and not a flag added here.
   */
  async run(now: Date = new Date()): Promise<AdminProgrammeListItem[]> {
    const rows = await this.prisma.programme.findMany({
      select: LIST_COLUMNS,
      orderBy: { updatedAt: 'desc' },
    });

    return rows.map((row) => listItemFrom(row, now));
  }
}

@Injectable()
export class AdminProgrammeQuery {
  constructor(
    private readonly prisma: PrismaService,
    private readonly storage: StorageClient,
    private readonly companyTerms: CompanyTermsQuery,
  ) {}

  async run(id: string, now: Date = new Date()): Promise<AdminProgramme> {
    const row = await this.prisma.programme.findUnique({
      where: { id },
      select: {
        ...LIST_COLUMNS,
        category: true,
        blurb: true,
        highlights: true,
        includes: true,
        excludes: true,
        depositPct: true,
        balanceDueDays: true,
        reminderDays: true,
        policy: true,
        cities: { select: { city: { select: { slug: true } } }, orderBy: { position: 'asc' } },
        itinerary: {
          select: {
            dayNo: true,
            title: true,
            body: true,
            whyWorthIt: true,
            thingsToDo: true,
            startTime: true,
            length: true,
            lengthUnit: true,
            place: { select: { slug: true } },
          },
          orderBy: { dayNo: 'asc' },
        },
        media: {
          select: {
            mediaId: true,
            caption: true,
            media: { select: { storageKey: true, alt: true, width: true, height: true } },
          },
          orderBy: { position: 'asc' },
        },
      },
    });

    if (!row) throw new DomainError('NOT_FOUND', 'No programme with that id.');

    const company = await this.companyTerms.run();

    return {
      ...listItemFrom(row, now),
      category: row.category,
      blurb: row.blurb === null ? null : translatedOf(row.blurb),
      highlights: listsOf(row.highlights),
      includes: listsOf(row.includes),
      excludes: listsOf(row.excludes),
      depositPct: row.depositPct,
      balanceDueDays: row.balanceDueDays,
      reminderDays: row.reminderDays,
      companyTerms: company,
      cities: row.cities.map((link) => link.city.slug),
      itinerary: row.itinerary.map((day) => ({
        dayNo: day.dayNo,
        title: translatedOf(day.title),
        body: day.body === null ? null : translatedOf(day.body),
        whyWorthIt: day.whyWorthIt === null ? null : translatedOf(day.whyWorthIt),
        thingsToDo: listsOf(day.thingsToDo),
        placeSlug: day.place?.slug ?? null,
        startTime: day.startTime,
        length: day.length,
        lengthUnit: day.lengthUnit,
      })),
      policy: policyOf(row.policy),
      photos: row.media.map((link) => ({
        mediaId: link.mediaId,
        url: this.storage.configured ? this.storage.publicUrl(link.media.storageKey) : null,
        alt: link.media.alt === null ? null : translatedOf(link.media.alt),
        caption: link.caption === null ? null : translatedOf(link.caption),
        width: link.media.width,
        height: link.media.height,
      })),
    };
  }
}

/** The columns both reads share, turned into what a screen can draw. */
function listItemFrom(
  row: {
    id: string;
    slug: string;
    title: unknown;
    status: string;
    days: number;
    nights: number;
    basePriceMinor: number;
    currency: string;
    featured: boolean;
    publishAt: Date | null;
    version: number;
    updatedAt: Date;
    type: { code: string };
  },
  now: Date,
): AdminProgrammeListItem {
  const status = row.status as ProgrammeStatus;

  return {
    id: row.id,
    slug: row.slug,
    title: translatedOf(row.title),
    status,
    type: row.type.code,
    days: row.days,
    nights: row.nights,
    basePriceMinor: row.basePriceMinor,
    currency: row.currency,
    featured: row.featured,
    // Asked of the same rule the website asks, never recomputed from the status here. A
    // `scheduled` programme is live from a moment, and a list that said "scheduled, so not live"
    // would be wrong for every one of them whose moment has passed.
    liveOnSite: isVisibleToVisitors({ status, publishAt: row.publishAt }, now),
    publishAt: row.publishAt,
    version: row.version,
    updatedAt: row.updatedAt,
  };
}

/**
 * A `jsonb` list of strings in both languages, read defensively.
 *
 * The same reason `translatedOf` exists, which its own comment gives: a type that lies about the
 * data stops the compiler helping, and this repository has shipped that fault four times —
 * `TP-33`'s empty city names, `TP-440`'s dropped place fields, `TP-43`'s thrown-away add-on
 * extras and `TP-46`'s null voucher expiries. The column is `[]` by default and was written by
 * the seed, so anything in it is possible until something has read it.
 */
function listsOf(value: unknown): { en: string[]; ar: string[] } {
  const side = (key: 'en' | 'ar'): string[] => {
    if (typeof value !== 'object' || value === null) return [];

    const list = (value as Record<string, unknown>)[key];

    return Array.isArray(list) ? list.filter((item): item is string => typeof item === 'string') : [];
  };

  return { en: side('en'), ar: side('ar') };
}
