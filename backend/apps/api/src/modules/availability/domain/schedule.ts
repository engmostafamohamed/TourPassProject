/**
 * A programme's schedule, and the dates it produces.
 *
 * **This is where we part company with the prototype.** It computes departures on every page
 * load from the schedule and never stores them, so two people can book the last seat at the
 * same moment and both succeed — there is no row to lock. We generate the same dates and store
 * a `Departure` for each, which is what the seat lock in `TP-6` will take hold of (CLAUDE.md).
 *
 * The rules themselves are the prototype's, read out of `pxSched` and `pxDepartures` in
 * `design/tp-store.js`, and they are ported here as pure functions so they can be tested
 * against dates rather than against a running page.
 */

export type ScheduleMode = 'dates' | 'weekly' | 'daily' | 'request';

export interface Schedule {
  mode: ScheduleMode;
  /** 0 = Sunday, as the prototype stores them. Only read in `weekly` mode. */
  weekdays: number[];
  seatsPerDeparture: number;
  /** Hours before departure after which it can no longer be booked. */
  cutoffHours: number;
  runsFrom: Date | null;
  runsUntil: Date | null;
  /** How far ahead dates are offered. */
  horizonDays: number;
  paused: boolean;
}

export interface Blackout {
  fromDate: Date;
  toDate: Date;
}

const DAY_MS = 86_400_000;

/** A calendar day in UTC, with no time: trip dates are `date`, not an instant (D12). */
export function startOfUtcDay(moment: Date): Date {
  return new Date(Date.UTC(moment.getUTCFullYear(), moment.getUTCMonth(), moment.getUTCDate()));
}

function addDays(day: Date, count: number): Date {
  return new Date(day.getTime() + count * DAY_MS);
}

/** True when the date falls inside a blackout, or outside the season the programme runs in. */
export function isBlocked(schedule: Schedule, blackouts: Blackout[], date: Date): boolean {
  if (schedule.runsFrom && date < schedule.runsFrom) return true;
  if (schedule.runsUntil && date > schedule.runsUntil) return true;

  return blackouts.some((period) => date >= period.fromDate && date <= period.toDate);
}

/**
 * Every date this schedule should have a departure on, from `from` to the horizon.
 *
 * `request` produces none: those programmes are arranged by hand, and a visitor picks a date
 * when booking rather than from a list. `dates` produces none either — those are entered one
 * by one in the admin, so there is nothing to generate.
 *
 * A paused programme still *has* its dates; pausing stops them being offered, which is a
 * question for `isBookable`, not for this. Generating nothing while paused would delete the
 * schedule's history the moment somebody ticked a box.
 */
export function scheduledDates(schedule: Schedule, blackouts: Blackout[], from: Date): Date[] {
  if (schedule.mode === 'request' || schedule.mode === 'dates') return [];

  const start = startOfUtcDay(from);
  const dates: Date[] = [];

  for (let offset = 0; offset <= schedule.horizonDays; offset += 1) {
    const date = addDays(start, offset);
    const matchesWeekday = schedule.mode === 'daily' || schedule.weekdays.includes(date.getUTCDay());

    if (matchesWeekday && !isBlocked(schedule, blackouts, date)) dates.push(date);
  }

  return dates;
}

/**
 * When booking closes for a departure.
 *
 * The prototype measures the cut-off from four hours before midnight on the day of travel —
 * `parseIso(iso) - 4h - cutoffH`. That four hours is not arbitrary: its dates are parsed in the
 * browser's zone, and the subtraction is what makes a "48 hour" cut-off land in the afternoon
 * two days before rather than at midnight. Kept, so our answer matches its screens.
 */
export function bookingClosesAt(schedule: Schedule, departureDate: Date): Date {
  const PROTOTYPE_OFFSET_HOURS = 4;
  return new Date(departureDate.getTime() - (PROTOTYPE_OFFSET_HOURS + schedule.cutoffHours) * 3_600_000);
}

/** Whether a visitor may still book this date at this moment. */
export function isBookable(
  schedule: Schedule,
  blackouts: Blackout[],
  departureDate: Date,
  now: Date,
): boolean {
  if (schedule.paused) return false;
  if (isBlocked(schedule, blackouts, departureDate)) return false;

  return bookingClosesAt(schedule, departureDate) > now;
}
