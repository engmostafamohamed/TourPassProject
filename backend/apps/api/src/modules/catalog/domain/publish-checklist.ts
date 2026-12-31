/**
 * What a programme must have before it may go live — `UC-S07`, and the gate on `UC-S06`.
 *
 * `basicsProblem` is the other half of this pair and says why they are two files: **a draft only
 * needs its English title**, because a programme is written over days by several people. This is
 * the list that is checked when somebody publishes, which is the prototype's `peErrors(f, full)`
 * with `full` true (`design/tourpass-admin.html:16882`) plus `peXErrors` (`:17020`).
 *
 * ## Three sources, and they do not agree
 *
 * 1. **The prototype** checks the title, the cities, the duration, the seats, the English blurb,
 *    at least one named day, a price above zero, the deal's own numbers, and the SEO lengths —
 *    then twenty more in `peXErrors` across the dates, price, route, info and agents tabs.
 * 2. **`structure.txt`** plans this file as *"Price, days, photos, EN + AR"*.
 * 3. **`TP-59` and `TP-60`** both say *"price, days, photos, English and Arabic"*.
 *
 * The prototype checks **neither a photograph nor the Arabic**, and the issue asks for both. The
 * issue wins, because a programme with no photograph renders the tinted placeholder `TP-452`
 * built for a city nobody bundled a picture for, and an English-only programme is half a site in
 * a country where half the travellers read Arabic. So the list below is the issue's five plus the
 * portable half of the prototype's, and every item says where it came from.
 *
 * ## What is deliberately not here, and why
 *
 * Most of `peXErrors` is **already enforced at the save**, by the tab that owns it: the schedule's
 * own numbers by `saveSchedule` (`TP-57`), every pricing rule and the deal by `savePricing`
 * (`TP-58`), the policy's refund tiers by `savePolicies` (`TP-56`). A second copy here would be
 * the twelfth one-rule-twice fault in this repository, and it could only ever disagree. A rule is
 * on this list when it asks *"is something missing"*, not *"is something wrong"* — the second
 * question is answered before a value is ever stored.
 *
 * Three of the prototype's checks have nothing to check against:
 *
 * - **the route's cities** (`rqErrCities`): `routes` has no editor yet, so no publish can break it;
 * - **the SEO lengths** (`peErrSeoTitle`, `peErrSeoDesc`): `seo` is a `jsonb` column with no
 *   writer, so it is always `{}`;
 * - **the agent split and net price** (`agpErrSplit`, `agpErrNet`): the agent module is `v1.2.0`.
 *
 * They are named here rather than skipped silently, so the next person reads a decision instead of
 * wondering what happened to twenty checks.
 */
/**
 * Which tab of the editor fixes an item.
 *
 * This is the part a careless version drops, and it is why the prototype's own checks carry
 * `{ tab, k, msg }`: `TP-60`'s criterion is that each missing item **links to the tab that fixes
 * it**, and a list of sentences with no destination makes a manager hunt through six tabs.
 *
 * The names are the editor's own (`EDITOR_TABS` in the admin app), so a renamed tab fails a test
 * rather than producing a link to nothing.
 */
export const CHECKLIST_TABS = ['basics', 'days', 'photos', 'policies', 'dates', 'price'] as const;

export type ChecklistTab = (typeof CHECKLIST_TABS)[number];

/** One line of the ready-to-publish list. */
export interface ChecklistItem {
  /** Stable across languages and renames, so the admin can key its own copy off it. */
  key: ChecklistItemKey;
  /** Where to go to fix it. */
  tab: ChecklistTab;
  /** True when this programme satisfies it. */
  done: boolean;
  /**
   * What is missing, in English, for a manager who is not going to read the code.
   *
   * It is sent by the API rather than looked up in the admin's own catalogue on purpose: the same
   * sentence is what a refusal carries in `details.checklist` (`D73`), and two copies of it in
   * two languages on two sides is how a refusal and a checklist start describing the same gap
   * differently.
   */
  message: string;
}

export type ChecklistItemKey =
  | 'titleEn'
  | 'titleAr'
  | 'blurbEn'
  | 'blurbAr'
  | 'cities'
  | 'itinerary'
  | 'photo'
  | 'price'
  | 'schedule'
  | 'meetingPoint';

/** Everything the list reads. Nothing else, so it stays testable with no database. */
export interface PublishCandidate {
  /**
   * `package`, `route` or `day`. A plain string and not a union, because the kinds are **rows**
   * in `programme_types` and not a database enum — `GET /programmes/types` reads them from the
   * table (`TP-55`), so a hand-written union here would be a copy of data, which is the fault
   * that shipped in `TP-33`. `programme-pricing.query.ts` types it the same way for the same
   * reason.
   */
  type: string;
  title: { en: string; ar: string };
  blurb: { en: string; ar: string } | null;
  basePriceMinor: number;
  /** How many cities the programme visits. */
  cityCount: number;
  /** Its itinerary days, in order. A day counts only when it has an English title. */
  itinerary: readonly { titleEn: string }[];
  /** How many photographs are attached. */
  photoCount: number;
  /**
   * Whether the programme has a `schedules` row at all.
   *
   * Deliberately **not** "can produce at least one date". `paused` and `mode: 'request'` are
   * states somebody chose on the dates tab — a by-request programme sells by enquiry and a
   * paused one is a calendar a manager closed on purpose — so asking for a bookable date would
   * mean a live programme could never be paused or re-published. What the item is really for is
   * the programme with **no row behind that tab at all**: nothing generates a date for it,
   * `groupLimitsOf` falls back to figures nobody set, and the page offers no date and no
   * explanation (`TP-97`).
   */
  hasSchedule: boolean;
  /** Where a day trip meets, from `policy.meeting`. Empty or absent is missing. */
  meetingPoint: string;
}

const filled = (value: string | undefined | null): boolean => (value ?? '').trim().length > 0;

/**
 * The whole list, done and missing alike, in the order a person would work through it.
 *
 * It returns **every** item rather than only the failures, because the screen shows ticks as well
 * as gaps: a manager looking at a programme they did not write needs to see that the Arabic *is*
 * there, not merely that nothing complained about it.
 */
export function publishChecklist(programme: PublishCandidate): ChecklistItem[] {
  const dayTrip = programme.type === 'day';

  const items: ChecklistItem[] = [
    {
      key: 'titleEn',
      tab: 'basics',
      done: filled(programme.title.en),
      message: 'The English title is empty.',
    },
    {
      key: 'titleAr',
      tab: 'basics',
      done: filled(programme.title.ar),
      message: 'The Arabic title is empty.',
    },
    {
      key: 'cities',
      tab: 'basics',
      done: programme.cityCount > 0,
      message: 'No city has been chosen, so the programme appears under no destination.',
    },
    {
      key: 'blurbEn',
      tab: 'basics',
      done: filled(programme.blurb?.en),
      message: 'The English summary is empty. It is the first thing a visitor reads.',
    },
    {
      key: 'blurbAr',
      tab: 'basics',
      done: filled(programme.blurb?.ar),
      message: 'The Arabic summary is empty.',
    },
    {
      key: 'itinerary',
      tab: 'days',
      // The prototype's own rule: at least one day with a title (`peErrDays`). A day with text
      // and no heading is refused by `saveItinerary` itself (`TP-56`), so it cannot be stored.
      done: programme.itinerary.some((day) => filled(day.titleEn)),
      message: 'No day has been written yet.',
    },
    {
      key: 'photo',
      tab: 'photos',
      done: programme.photoCount > 0,
      message: 'There is no photograph, so every card shows a placeholder.',
    },
    {
      key: 'price',
      tab: 'price',
      done: programme.basePriceMinor > 0,
      message: 'The price is zero.',
    },
    {
      key: 'schedule',
      tab: 'dates',
      done: programme.hasSchedule,
      message: 'There are no dates to book, so the programme is published and unbookable.',
    },
  ];

  // Ported from `peXErrors`: `if (f.type === 'day' && !String(inf.start || '').trim())`. A day
  // trip has no hotel to be collected from, so where and when to meet is the whole arrangement;
  // a multi-day programme collects from a hotel and says so in its own pickups.
  if (dayTrip) {
    items.push({
      key: 'meetingPoint',
      tab: 'policies',
      done: filled(programme.meetingPoint),
      message: 'A day trip needs a meeting point, because there is no hotel pickup.',
    });
  }

  return items;
}

/** The items that are not done. Empty means the programme may be published. */
export const missingForPublish = (programme: PublishCandidate): ChecklistItem[] =>
  publishChecklist(programme).filter((item) => !item.done);

export const isReadyToPublish = (programme: PublishCandidate): boolean =>
  missingForPublish(programme).length === 0;
