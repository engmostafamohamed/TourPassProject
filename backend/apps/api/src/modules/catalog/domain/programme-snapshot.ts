/**
 * What a published revision holds, and what a restore will read back.
 *
 * `ProgrammeRevision.snapshot` is a `Json` column whose only description is *"The full programme
 * as it was published"*, so its shape is a contract between the command that writes one (`TP-59`)
 * and the one that restores it (`UC-S08`, `TP-61`). Writing that shape twice is the fault this
 * repository has recorded twelve times — `seatsFor`, `DEFAULT_CHILD_PCT`, the photo maps,
 * `travellers-text`, `scheduleFrom`, `translatedOf`, `seatsLeft`, `bookLink`, the programme kinds,
 * `translatedPair`, the Prisma error check, `asRuleRows` — so it is here, once, built by a pure
 * function from rows and pinned by a spec.
 *
 * ## It holds the content the catalogue owns, and that is not an arbitrary line
 *
 * The basics with the base price and the payment terms, the cities in order, the day-by-day plan,
 * the policy and the gallery. **The pricing rules and the deal are not in it**, and they cannot
 * be: `modules/pricing` owns `pricing_rules`, `modules/promotions` owns `deals`, and
 * `PricingModule` already imports `CatalogModule` — so a read in the other direction is a cycle
 * dependency-cruiser refuses. It is also the better answer. A season is a **date window that is
 * still running** and a deal counts `seats_sold` against **real bookings**, so restoring last
 * month's copy of either would reopen a promotion that has ended and reset a counter against
 * money people have paid.
 *
 * **The departures and the schedule are out for that second reason alone.** A `Departure` carries
 * `seats_sold`, a guide, a price and a status somebody chose; `TP-57` is explicit that generation
 * *only ever adds*, for exactly this. A calendar is not content and does not go back.
 *
 * **The id, the slug and the status are out too.** The slug is in every link anybody has shared,
 * so a restore that moved it would break the lot; the status is what the restore is *for*, and
 * `UC-S08` says a restored copy becomes the **draft** rather than going live again.
 *
 * **The version is out.** It is a column on the revision row, where the unique index per
 * programme already keeps it, and a copy inside the blob is a second number to disagree with it.
 */

/** Translated text as the database holds it: `{ en, ar }`, or null where the column allows one. */
export type SnapshotText = { en: string; ar: string } | null;

export interface SnapshotDay {
  dayNo: number;
  title: SnapshotText;
  body: SnapshotText;
  /** The place's slug, never its id: a restore has to survive the row being rewritten. */
  placeSlug: string | null;
  startTime: string | null;
  length: number | null;
  lengthUnit: string | null;
  whyWorthIt: SnapshotText;
  thingsToDo: unknown;
}

export interface SnapshotPhoto {
  /** The stored object's key, which is what identifies a photograph across environments. */
  storageKey: string;
  position: number;
  caption: unknown;
}

export interface ProgrammeSnapshot {
  /** The programme kind's code (`package`, `route`, `day`), not its id. */
  type: string;
  title: SnapshotText;
  blurb: SnapshotText;
  highlights: unknown;
  includes: unknown;
  excludes: unknown;
  days: number;
  nights: number;
  basePriceMinor: number;
  currency: string;
  depositPct: number | null;
  balanceDueDays: number | null;
  reminderDays: number | null;
  featured: boolean;
  category: string;
  policy: unknown;
  seo: unknown;
  /** City slugs in the order they are visited; the order is part of the trip. */
  cities: string[];
  itinerary: SnapshotDay[];
  photos: SnapshotPhoto[];
}

/** The rows the snapshot is built from, named so the builder can be tested with no database. */
export interface SnapshotRows {
  type: { code: string };
  title: unknown;
  blurb: unknown;
  highlights: unknown;
  includes: unknown;
  excludes: unknown;
  days: number;
  nights: number;
  basePriceMinor: number;
  currency: string;
  depositPct: number | null;
  balanceDueDays: number | null;
  reminderDays: number | null;
  featured: boolean;
  category: string;
  policy: unknown;
  seo: unknown;
  cities: readonly { city: { slug: string } }[];
  itinerary: readonly {
    dayNo: number;
    title: unknown;
    body: unknown;
    place: { slug: string } | null;
    startTime: string | null;
    length: number | null;
    lengthUnit: string | null;
    whyWorthIt: unknown;
    thingsToDo: unknown;
  }[];
  media: readonly { position: number; caption: unknown; media: { storageKey: string } }[];
}

/**
 * Build the snapshot.
 *
 * The days and the photographs are sorted here rather than trusted from the caller: the order is
 * part of what is being recorded — day 3 after day 2, the first photograph first — and a snapshot
 * that depended on a forgotten `orderBy` would restore a trip in whatever order the database
 * happened to answer in.
 */
export function programmeSnapshot(rows: SnapshotRows): ProgrammeSnapshot {
  return {
    type: rows.type.code,
    title: asText(rows.title),
    blurb: asText(rows.blurb),
    highlights: rows.highlights,
    includes: rows.includes,
    excludes: rows.excludes,
    days: rows.days,
    nights: rows.nights,
    basePriceMinor: rows.basePriceMinor,
    currency: rows.currency,
    depositPct: rows.depositPct,
    balanceDueDays: rows.balanceDueDays,
    reminderDays: rows.reminderDays,
    featured: rows.featured,
    category: rows.category,
    policy: rows.policy,
    seo: rows.seo,
    cities: rows.cities.map((link) => link.city.slug),
    itinerary: [...rows.itinerary]
      .sort((a, b) => a.dayNo - b.dayNo)
      .map((day) => ({
        dayNo: day.dayNo,
        title: asText(day.title),
        body: asText(day.body),
        placeSlug: day.place?.slug ?? null,
        startTime: day.startTime,
        length: day.length,
        lengthUnit: day.lengthUnit,
        whyWorthIt: asText(day.whyWorthIt),
        thingsToDo: day.thingsToDo,
      })),
    photos: [...rows.media]
      .sort((a, b) => a.position - b.position)
      .map((photo) => ({
        storageKey: photo.media.storageKey,
        position: photo.position,
        caption: photo.caption,
      })),
  };
}

/**
 * A `jsonb` translated column as `{ en, ar }`, or null.
 *
 * It deliberately does not use `translatedOf` from `@tourpass/shared`, and the difference
 * matters: that one answers a **string** for reading, filling a missing language in from the
 * other. A snapshot is a record of what was stored, so an absent Arabic stays absent rather than
 * being quietly replaced by the English and restored as if somebody had written it.
 */
function asText(value: unknown): SnapshotText {
  if (typeof value !== 'object' || value === null) return null;

  const text = value as { en?: unknown; ar?: unknown };

  return {
    en: typeof text.en === 'string' ? text.en : '',
    ar: typeof text.ar === 'string' ? text.ar : '',
  };
}
