/**
 * The calendar day it is in Egypt.
 *
 * Instants are stored and computed in UTC (D12), and that is right for everything that happens
 * at a moment. A *date* is different: a trip date, a balance due date and a report's day are
 * calendar days in the business's own calendar, and between midnight and 2 a.m. in Cairo the UTC
 * day is still yesterday. Asking "has that date gone by?" in UTC is wrong for those two hours
 * every night, which is long enough to show a customer a payment due the day before.
 *
 * Egypt observes summer time again since 2023, so the offset is +02:00 or +03:00 depending on
 * the date. `Intl` reads that from the tz database rather than assuming either.
 */

export const CAIRO_TIME_ZONE = 'Africa/Cairo';

/** `en-CA` formats a date as `2026-12-14`, which is the ISO calendar date. */
const CAIRO_DAY = new Intl.DateTimeFormat('en-CA', {
  timeZone: CAIRO_TIME_ZONE,
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
});

/** The calendar day in Cairo at a given instant, as `2026-12-14`. */
export function cairoDay(instant: Date = new Date()): string {
  return CAIRO_DAY.format(instant);
}

/**
 * Every part of an instant as Cairo reads it, so the offset can be worked out from it.
 *
 * `hour12: false` matters: without it `en-CA` renders midnight as `24` and the arithmetic below
 * lands a day out.
 */
const CAIRO_PARTS = new Intl.DateTimeFormat('en-CA', {
  timeZone: CAIRO_TIME_ZONE,
  hour12: false,
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
  hour: '2-digit',
  minute: '2-digit',
  second: '2-digit',
});

/** How far ahead of UTC Cairo is at this instant, in minutes: 120 in winter, 180 in summer. */
function cairoOffsetMinutes(at: Date): number {
  const parts = Object.fromEntries(
    CAIRO_PARTS.formatToParts(at).map((part) => [part.type, part.value]),
  ) as Record<string, string>;

  const asIfUtc = Date.UTC(
    Number(parts.year),
    Number(parts.month) - 1,
    Number(parts.day),
    Number(parts.hour),
    Number(parts.minute),
    Number(parts.second),
  );

  // The seconds are whole, so compare against a whole-second instant or the remainder shows up
  // as a stray fraction of a minute.
  return (asIfUtc - Math.floor(at.getTime() / 1000) * 1000) / 60_000;
}

/**
 * The instant a Cairo calendar day begins, for `2027-01-02` and the like.
 *
 * Needed wherever a rule counts *hours* to a trip date: a trip date is a calendar day (`D12`), and
 * "free cancellation up to 24 hours before departure" has to count from the moment that day
 * starts in Egypt. Reading the day as UTC midnight would hand the traveller two or three extra
 * hours, which is small, and reading it as a fixed `+02:00` would be an hour wrong every summer,
 * which is not.
 *
 * **Two passes, and the second is the point.** The offset is read at UTC midnight to make a first
 * guess, then read again *at that guess*, because a clock change in the small hours of that very
 * night puts the two an hour apart — and the second reading is the one that applies.
 */
export function cairoDayStart(day: string): Date {
  const utcMidnight = Date.parse(`${day}T00:00:00Z`);
  if (Number.isNaN(utcMidnight)) {
    throw new RangeError(`Not a calendar day: ${day}`);
  }

  const guess = new Date(utcMidnight - cairoOffsetMinutes(new Date(utcMidnight)) * 60_000);

  return new Date(utcMidnight - cairoOffsetMinutes(guess) * 60_000);
}

/**
 * Whole calendar days from one Cairo day to another, both `YYYY-MM-DD`.
 *
 * In UTC on purpose, the same as `balance.ts`'s own day arithmetic: both ends are already Cairo
 * days, so the count between them has no time of day in it, and going through a local `Date`
 * would shift it by one on any machine behind UTC.
 */
export function cairoDaysBetween(from: string, to: string): number {
  return Math.round((Date.parse(`${to}T00:00:00Z`) - Date.parse(`${from}T00:00:00Z`)) / 86_400_000);
}
