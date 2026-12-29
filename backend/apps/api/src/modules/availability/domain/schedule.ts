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

/**
 * The four ways a programme's dates come into being. Equal to the `schedule_mode` enum, asserted
 * in the spec — it was a hand-written union with nothing tying it to the database until `TP-57`
 * needed a list to put on a form, and a fifth mode added to the schema would have been accepted
 * by Prisma and refused by every reader here.
 */
export const SCHEDULE_MODES = ['dates', 'weekly', 'daily', 'request'] as const;

export type ScheduleMode = (typeof SCHEDULE_MODES)[number];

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

/**
 * What a programme departs on when nobody has said.
 *
 * **Every one of the twelve seeded programmes takes these**, because the prototype configures no
 * schedule at all — the same thing `TP-90` found for pricing. So these are not a fallback nobody
 * reaches: they are the behaviour of the whole catalogue, and `pxSched` in `design/tp-store.js`
 * is where each number comes from. `schedule.spec.ts` reads that file as text and fails if ours
 * stop matching it.
 *
 * **They depend on the programme type, which is why they are here and not a column default.**
 * A day trip runs every day, closes 12 hours ahead and is offered 60 days out; anything longer
 * runs on Saturdays, closes 48 hours ahead and is offered 180 days out. PostgreSQL cannot
 * express "it depends on a column in another table", so a `@default` can only ever be right for
 * one of the two — and `availability.prisma`'s were right for neither.
 */
export const SCHEDULE_DEFAULTS = {
  day: {
    mode: 'daily',
    weekdays: [0, 1, 2, 3, 4, 5, 6],
    cutoffHours: 12,
    horizonDays: 60,
  },
  package: {
    mode: 'weekly',
    /** Saturday. The prototype's `[6]`, and the week starts on Sunday in its numbering. */
    weekdays: [6],
    cutoffHours: 48,
    horizonDays: 180,
  },
} as const satisfies Record<
  string,
  { mode: ScheduleMode; weekdays: number[]; cutoffHours: number; horizonDays: number }
>;

/** Seats on a departure nobody has sized, and the floor the prototype clamps every count to. */
export const DEFAULT_SEATS_PER_DEPARTURE = 16;

/**
 * The shortest horizon the prototype will accept: `Math.max(7, …)`.
 *
 * Without it a schedule saved with a horizon of 0 offers one date for ever — today's — and a
 * programme whose only bookable day has already passed its cut-off offers nothing at all, with
 * nothing in the admin to say why.
 */
export const MIN_HORIZON_DAYS = 7;

/** A programme type as the catalogue stores it: `package`, `route` or `day` (`TP-33`). */
type ProgrammeType = string;

/** Which set of defaults a type takes. Only a day trip differs; a route is a package by length. */
function defaultsFor(type: ProgrammeType): (typeof SCHEDULE_DEFAULTS)['day' | 'package'] {
  return type === 'day' ? SCHEDULE_DEFAULTS.day : SCHEDULE_DEFAULTS.package;
}

/** A stored `Schedule` row, as Prisma hands one over. `weekdays` is `Json`, so it is `unknown`. */
export interface ScheduleRow {
  mode: ScheduleMode;
  weekdays: unknown;
  seatsPerDeparture: number;
  cutoffHours: number;
  runsFrom: Date | null;
  runsUntil: Date | null;
  horizonDays: number;
  paused: boolean;
}

/**
 * The weekdays a `Json` column holds, or the default when it holds anything else.
 *
 * It is `Json`, so it holds whatever was last written to it — the same reason
 * `currenciesFrom` guards the currencies setting. A weekly programme whose weekdays are
 * unreadable would otherwise generate no date at all and look merely unpopular.
 */
function weekdaysFrom(stored: unknown, fallback: readonly number[]): number[] {
  if (!Array.isArray(stored)) return [...fallback];

  // `typeof day === 'number'` and not `Number(day)`: `Number(null)` is 0, which is a valid
  // weekday, so coercing would turn a null in the column into "it departs on Sundays".
  const days = stored.filter(
    (day): day is number => typeof day === 'number' && Number.isInteger(day) && day >= 0 && day <= 6,
  );

  return days.length > 0 ? [...new Set(days)] : [...fallback];
}

/**
 * The rules a programme departs under: its stored row where it has one, the defaults where it
 * does not, and the prototype's clamps over both.
 *
 * **One reader, because three had grown and they disagreed.** `seed.mts` built these by hand,
 * `list-departures.query.ts` built them again as an object literal with `weekdays: []` — true
 * only because `isBookable` happens not to read them — and `availability.prisma`'s column
 * defaults said something different from both. Two copies of one rule is one copy and one bug,
 * and this repository has written that down four times; three copies is the same thing twice.
 */
export function scheduleFrom(row: ScheduleRow | null, type: ProgrammeType): Schedule {
  const defaults = defaultsFor(type);

  if (!row) {
    return {
      mode: defaults.mode,
      weekdays: [...defaults.weekdays],
      seatsPerDeparture: DEFAULT_SEATS_PER_DEPARTURE,
      cutoffHours: defaults.cutoffHours,
      runsFrom: null,
      runsUntil: null,
      horizonDays: defaults.horizonDays,
      paused: false,
    };
  }

  return {
    mode: row.mode,
    weekdays: weekdaysFrom(row.weekdays, defaults.weekdays),
    // `Math.max(1, …)`: the prototype's own floor. A departure with no seats is not a departure,
    // and a schedule saved with zero would create rows that are full the moment they exist.
    seatsPerDeparture: Math.max(1, row.seatsPerDeparture),
    cutoffHours: Math.max(0, row.cutoffHours),
    runsFrom: row.runsFrom,
    runsUntil: row.runsUntil,
    horizonDays: Math.max(MIN_HORIZON_DAYS, row.horizonDays),
    paused: row.paused,
  };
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
