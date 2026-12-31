import { cairoOffset } from '@tourpass/shared';

/**
 * A Cairo day and the instants that bound it (`UC-S23` criterion 1).
 *
 * A `date` input holds a day and **no time zone at all**, and the endpoint takes an instant — so
 * something has to convert between them, and reading the input as UTC would move a reader's day
 * by two hours, or three in summer (`D12`). These two are each other's inverse and are kept
 * together for that reason: a filter read out of the address has to come back out of it the same
 * way, or a shared link means a different window from the one it was made with.
 *
 * The offset reader itself **has** moved: `TP-59`'s schedule picker is the second screen that
 * needs it, which is what this file's own first draft said would earn the move, so `cairoOffset`
 * now lives in `@tourpass/shared` beside its inverse. What stays here is the pair that is still
 * about a *day*: the next list screen with a date filter is where those earn theirs.
 */

/**
 * One end of a Cairo day, as the instant the endpoint takes.
 *
 * The offset comes from `cairoOffset`, which reads it rather than writing it down: Egypt is
 * `+02:00` in winter and `+03:00` from April to October, so a hard-coded offset is right for half
 * the year — the worst kind of wrong, because the filter quietly misses an hour of rows at each
 * end and nothing looks broken. It is asked at **noon** of the day in question, which is as far
 * from either edge of a summer-time change as a day gets.
 */
export function dayBound(day: string | undefined, end: 'start' | 'end'): { from?: string } | { to?: string } {
  if (day === undefined) return {};

  const noon = new Date(`${day}T12:00:00Z`);
  if (Number.isNaN(noon.getTime())) return {};

  const at = `${day}T${end === 'start' ? '00:00:00.000' : '23:59:59.999'}${cairoOffset(noon)}`;

  return end === 'start' ? { from: at } : { to: at };
}

/** The Cairo day an instant falls on, for a `date` input, which holds a day and no zone. */
export function dayOf(instant?: string): string {
  if (!instant) return '';
  const at = new Date(instant);
  if (Number.isNaN(at.getTime())) return '';

  // `en-CA` is the one locale Intl formats as `YYYY-MM-DD`, which is what the input takes.
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'Africa/Cairo' }).format(at);
}
