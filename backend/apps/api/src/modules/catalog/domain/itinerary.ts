/**
 * The day-by-day plan of a programme — `UC-S03`, criterion 1.
 *
 * ## What is language-neutral and what is not
 *
 * The prototype says it in its own words. `peDayDetails` in `design/tourpass-admin.html` carries
 * the comment *"where, when and how long are kept on the English day"*, and its two setters make
 * the distinction real: `neutral()` writes a value onto **both** languages at once, `text()`
 * writes only the one being edited. A place and a start time are facts about the trip; a title
 * and a paragraph are writing.
 *
 * Our columns already express that, which is why nothing here has to remember it: `placeId`,
 * `startTime`, `length` and `lengthUnit` are plain columns on `programme_days`, and `title`,
 * `body`, `whyWorthIt` and `thingsToDo` are `jsonb { en, ar }`.
 *
 * ## A length is in hours or minutes, never in days
 *
 * `DayLengthUnit` has no `days` member and does not need one, although the prototype's editor
 * offers an hours/days pair. The reason is that a *plan entry* in the prototype is not always one
 * day: for a route programme it is a **stop**, which is why `peDayClean` is called a second time
 * by the route importer with `{ len: st.days, unit: 'd' }`. In this schema a `ProgrammeDay` **is**
 * a day — `@@unique([programmeId, dayNo])` — and a stop that spans several of them is a
 * `RouteStop`, which has its own `days` and `nights` columns. So a length in days has nowhere to
 * go here because it belongs one table over, not because it was dropped.
 *
 * A fraction is kept rather than refused: the prototype rounds a length to the half
 * (`Math.round(len * 2) / 2`), so half an hour is a value somebody really types. `length` is an
 * `Int`, so `normalizeLength` turns a fractional hour into whole minutes.
 */
import { fieldProblem, type FieldProblem } from '@tourpass/shared';

/** Equal to the `day_length_unit` enum, asserted in the spec. */
export const DAY_LENGTH_UNITS = ['minutes', 'hours'] as const;

export type DayLengthUnit = (typeof DAY_LENGTH_UNITS)[number];

/** 24-hour clock, because the column is a string and a page has to be able to sort by it. */
export const START_TIME = /^([01]\d|2[0-3]):[0-5]\d$/u;

/**
 * The most days one programme may plan.
 *
 * A bound rather than a rule from the prototype, which has none: the editor sends the whole plan
 * in one request, so without a ceiling a mistyped loop in a client could post ten thousand days
 * and the transaction would hold the table while it wrote them. Sixty is far past the longest
 * trip anybody sells and small enough that the request is always cheap.
 */
export const MAX_PLANNED_DAYS = 60;

/** How much of a day the editor sends. `dayNo` is not here: the position decides it. */
export interface DayEdits {
  title: { en: string; ar: string };
  body: { en: string; ar: string } | null;
  whyWorthIt: { en: string; ar: string } | null;
  thingsToDo: { en: string[]; ar: string[] };
  /** A `Place`, by slug, or null. See `placeOrCity` below. */
  placeSlug: string | null;
  /** `HH:MM`, or null. */
  startTime: string | null;
  length: number | null;
  lengthUnit: DayLengthUnit | null;
}

/** A day as it is stored: the same thing, numbered, with the length in whole units. */
export interface PlannedDay extends Omit<DayEdits, 'length' | 'lengthUnit'> {
  dayNo: number;
  length: number | null;
  lengthUnit: DayLengthUnit | null;
}

/**
 * Whether a day says anything a traveller would read.
 *
 * The prototype drops a plan entry with no title and no body (`peDayClean` is filtered by
 * `(x) => x.t || x.b`), and that is the right rule widened to the fields we also keep: a card
 * holding only a place and a start time describes nothing, so it is an empty card somebody
 * opened and not a day of the trip. Dropped rather than refused — an empty row at the end of a
 * form is a person who changed their mind, not a mistake to tell them about.
 */
export function dayIsEmpty(day: DayEdits): boolean {
  const words = [
    day.title.en,
    day.title.ar,
    day.body?.en,
    day.body?.ar,
    day.whyWorthIt?.en,
    day.whyWorthIt?.ar,
    ...day.thingsToDo.en,
    ...day.thingsToDo.ar,
  ];

  return words.every((word) => (word ?? '').trim() === '');
}

/** Why a day will not save. One at a time, so the form has one message to show. */
export type DayProblem =
  | 'body_without_title'
  | 'bad_start_time'
  | 'length_without_unit'
  | 'unit_without_length'
  | 'length_not_positive'
  | 'too_many_days';

/**
 * The first thing wrong with a day, or `null`.
 *
 * `body_without_title` is the prototype's own `peErrDayTitle` — *a paragraph with no heading* —
 * and it is checked on the **English** title alone, because English is the language every text
 * in this product has (`D50`) and Arabic falls back to it. Asking for both would stop somebody
 * writing the plan before they have had it translated, which is how the plan is actually written.
 *
 * **Having at least one day is not checked here.** That is `peErrors(f, full)`'s rule, which
 * applies when a programme is *published* (`TP-59`), not when it is saved — the same reading
 * `TP-55` made of the wizard's three fields.
 */
export function dayProblem(day: DayEdits): DayProblem | null {
  const hasTitle = day.title.en.trim() !== '';
  const hasText =
    (day.body?.en ?? '').trim() !== '' ||
    (day.whyWorthIt?.en ?? '').trim() !== '' ||
    day.thingsToDo.en.some((thing) => thing.trim() !== '');

  if (!hasTitle && hasText) return 'body_without_title';
  if (day.startTime !== null && !START_TIME.test(day.startTime)) return 'bad_start_time';
  if (day.length !== null && day.lengthUnit === null) return 'length_without_unit';
  if (day.lengthUnit !== null && day.length === null) return 'unit_without_length';
  if (day.length !== null && !(day.length > 0)) return 'length_not_positive';

  return null;
}

const DAY_MESSAGES: Readonly<Record<DayProblem, string>> = {
  body_without_title: 'Give this day a title in English before writing about it.',
  bad_start_time: 'Write the start time as HH:MM, such as 08:30.',
  length_without_unit: 'Say whether that length is in hours or minutes.',
  unit_without_length: 'Say how long the day is, or clear the unit.',
  length_not_positive: 'A length has to be more than nothing.',
  too_many_days: `A programme may plan at most ${String(MAX_PLANNED_DAYS)} days.`,
};

/**
 * The refusal, in `D51`'s one shape, with the path into the body the form reads a control by.
 *
 * The switch has **no `default`**, so a seventh problem fails to compile rather than reaching a
 * client as a field problem with no field — the device `travellerFieldProblem` uses (`D51`).
 */
export function dayFieldProblem(
  problem: DayProblem,
  index: number,
): { fields: FieldProblem[]; message: string } {
  const message = DAY_MESSAGES[problem];
  const at = `days.${String(index)}`;

  const path = ((): string => {
    switch (problem) {
      case 'body_without_title':
        return `${at}.title.en`;
      case 'bad_start_time':
        return `${at}.startTime`;
      case 'length_without_unit':
      case 'length_not_positive':
        return `${at}.length`;
      case 'unit_without_length':
        return `${at}.lengthUnit`;
      case 'too_many_days':
        return 'days';
    }
  })();

  return { ...fieldProblem(path, problem, message), message };
}

/**
 * A length as the column can hold it: a whole number, in the smallest unit that keeps it whole.
 *
 * 2.5 hours is 150 minutes, 1 hour stays 1 hour. Converting every hour to minutes would be
 * simpler and would lose the editor's own words — a four-hour visit reading as 240 minutes is a
 * number somebody has to divide to understand.
 */
export function normalizeLength(
  length: number | null,
  unit: DayLengthUnit | null,
): { length: number | null; lengthUnit: DayLengthUnit | null } {
  if (length === null || unit === null) return { length: null, lengthUnit: null };
  if (unit === 'hours' && !Number.isInteger(length)) {
    return { length: Math.round(length * 60), lengthUnit: 'minutes' };
  }

  return { length: Math.round(length), lengthUnit: unit };
}

/**
 * The plan as it will be stored: empty days dropped, the rest numbered from 1.
 *
 * **Renumbering is not cosmetic.** `programme_days` is `@@unique([programmeId, dayNo])`, so the
 * numbers are the identity of the rows; a save that kept the numbers it was sent would refuse a
 * reorder, and one that left a gap after a deleted day would publish a trip that goes from day 2
 * to day 4. The position in the list is the day number, and nothing else decides it.
 */
export function plannedDays(days: readonly DayEdits[]): PlannedDay[] {
  return days
    .filter((day) => !dayIsEmpty(day))
    .map((day, index) => ({
      ...day,
      dayNo: index + 1,
      ...normalizeLength(day.length, day.lengthUnit),
    }));
}
