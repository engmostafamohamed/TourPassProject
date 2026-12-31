/**
 * Cairo wall-clock time, in both directions.
 *
 * The business runs in Cairo and the API speaks instants (`D12`), while every date and time
 * control a browser has — `date`, `datetime-local` — holds a wall clock with **no zone at all**.
 * So something has to convert, and reading a control as UTC moves a planner's time by two hours,
 * or three in summer.
 *
 * **The offset is read rather than written down.** Egypt is `+02:00` in winter and `+03:00` from
 * April to October — summer time came back in 2023 — so a hard-coded offset is right for half the
 * year, which is the worst kind of wrong: the time quietly lands an hour out and nothing looks
 * broken.
 *
 * These live here rather than in a feature because the second screen needing them has arrived:
 * `TP-75`'s activity-log filter read the offset for a `date` and said in its own words that *"the
 * second list screen with a date filter is where they earn a move"*, and `TP-59`'s schedule picker
 * is that second screen. The formatters that go the other way — `formatCairoDay`,
 * `formatCairoMoment` — are in `format/money.ts` beside the rest of the `Intl` work; these are
 * the inverse, and they belong with the zone rather than with the formatting.
 */

const CAIRO = 'Africa/Cairo';

/**
 * What Cairo's offset from UTC is at an instant, as `+02:00` or `+03:00`.
 *
 * `longOffset` is the one `timeZoneName` style that yields `GMT+03:00`; the fallback is `+00:00`
 * rather than a guess at the usual value, because a wrong offset that looks plausible is harder
 * to notice than one that is obviously nought.
 */
export function cairoOffset(at: Date): string {
  if (Number.isNaN(at.getTime())) return '+00:00';

  const name = new Intl.DateTimeFormat('en', { timeZone: CAIRO, timeZoneName: 'longOffset' })
    .formatToParts(at)
    .find((part) => part.type === 'timeZoneName')?.value;

  return name?.replace('GMT', '') || '+00:00';
}

/**
 * A `datetime-local` value, read as Cairo wall clock, as the instant the API takes.
 *
 * Null for anything a browser can hand over that is not a time — an empty control, or a typed
 * value a `date`-less browser left half finished — so a caller has one thing to check rather than
 * an `Invalid Date` to carry about.
 *
 * The offset is taken **at the time being named**, not at the moment of asking: somebody
 * scheduling a launch in July from a desk in January must get July's offset, which is the whole
 * reason this is not a constant.
 */
export function cairoInstant(local: string): string | null {
  if (local.trim() === '') return null;

  // Read once as UTC only to find out which side of a summer-time change the date falls on, then
  // again with the offset that applies there. A minute either side of the change is the one case
  // this cannot be exactly right about, and no arithmetic can be: that minute happens twice.
  const guess = new Date(`${local}:00Z`);
  if (Number.isNaN(guess.getTime())) return null;

  const at = new Date(`${local}:00${cairoOffset(guess)}`);

  return Number.isNaN(at.getTime()) ? null : at.toISOString();
}

/**
 * An instant as the `YYYY-MM-DDTHH:mm` a `datetime-local` control takes, in Cairo.
 *
 * Built from the parts rather than from a sliced ISO string, because the ISO string is UTC and
 * slicing it would show a planner a different hour from the one their colleague scheduled.
 */
export function cairoLocalValue(instant: string): string {
  const at = new Date(instant);
  if (Number.isNaN(at.getTime())) return '';

  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: CAIRO,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).formatToParts(at);

  const of = (type: Intl.DateTimeFormatPartTypes) => parts.find((part) => part.type === type)?.value ?? '';
  // `hour12: false` gives 24 for midnight in some engines; the control wants 00.
  const hour = of('hour') === '24' ? '00' : of('hour');

  return `${of('year')}-${of('month')}-${of('day')}T${hour}:${of('minute')}`;
}
