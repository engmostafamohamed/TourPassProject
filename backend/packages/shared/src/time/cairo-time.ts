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
