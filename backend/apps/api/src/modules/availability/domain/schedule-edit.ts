/**
 * What the schedule form refuses — `UC-S04`, criterion 1.
 *
 * Every rule here is the prototype's own, from `peErrors(f, full)` in
 * `design/tourpass-admin.html:17023`, which is the function its editor calls before it will save:
 *
 * ```js
 * if (sc.mode === 'weekly' && !(sc.days || []).length)   → pxErrDays
 * if (sc.from && sc.until && sc.until < sc.from)         → pxErrRun
 * if (num(sc.minPax) > num(sc.maxPax))                   → pxErrPax
 * if ((sc.blackout || []).some(r => r.from && r.to && r.to < r.from)) → pxErrOff
 * ```
 *
 * **The dates-mode rule is deliberately not ported.** The prototype also refuses a `dates`
 * schedule with no future open date, because its dates live *inside* the schedule object. Ours
 * are `Departure` rows added one at a time (`domain/schedule.ts`: *"those are entered one by one
 * in the admin"*), so refusing the schedule for them would refuse the save a planner has to make
 * **before** they can add the first date. Whether a published programme has a bookable date is
 * the publish gate's question (`TP-59`), and `programme-basics.ts` is where it belongs.
 *
 * **A blackout with one end missing is not refused**, which looks like an omission and is the
 * prototype's own condition: `r.from && r.to && r.to < r.from` compares two dates only when both
 * are there. Our columns are both `NOT NULL`, so the DTO is what refuses a half-filled row, and
 * this file is left saying only what the prototype says.
 */
import { fieldProblem, type FieldProblem } from '@tourpass/shared';

import { MAX_SEATS_PER_DEPARTURE } from './departure-edit.js';
import { MIN_HORIZON_DAYS, type ScheduleMode } from './schedule.js';

/** The longest season the form will take, so a typo cannot ask for ten thousand dates. */
export const MAX_HORIZON_DAYS = 730;

/** The prototype clamps a cut-off to at least 0; a day may not close before it is offered. */
export const MAX_CUTOFF_HOURS = 720;

/** The largest group one booking may carry. The prototype's `+` buttons stop at 12; this is slack. */
export const MAX_GROUP_SIZE = 200;

/** The most blackout ranges one programme may carry, so a form cannot post an unbounded list. */
export const MAX_BLACKOUTS = 40;

/** A blackout as the form sends it: both ends, because both columns are `NOT NULL`. */
export interface BlackoutEdits {
  fromDate: string;
  toDate: string;
  reason: string | null;
}

/** The schedule as the form sends it. A whole form, so every field is required. */
export interface ScheduleEdits {
  mode: ScheduleMode;
  weekdays: number[];
  seatsPerDeparture: number;
  cutoffHours: number;
  runsFrom: string | null;
  runsUntil: string | null;
  horizonDays: number;
  minPax: number;
  maxPax: number;
  paused: boolean;
  blackouts: BlackoutEdits[];
}

export type ScheduleProblem =
  | 'weekly_without_weekdays'
  | 'season_ends_before_it_starts'
  | 'min_above_max'
  | 'blackout_ends_before_it_starts'
  | 'too_many_blackouts';

/** Which blackout row was wrong, so the message can point at a control rather than at the list. */
export interface ScheduleFault {
  problem: ScheduleProblem;
  /** The index of the offending blackout, for the two problems that have one. */
  blackoutIndex?: number;
}

export function scheduleProblem(edits: ScheduleEdits): ScheduleFault | null {
  if (edits.mode === 'weekly' && edits.weekdays.length === 0) {
    return { problem: 'weekly_without_weekdays' };
  }

  if (edits.runsFrom !== null && edits.runsUntil !== null && edits.runsUntil < edits.runsFrom) {
    return { problem: 'season_ends_before_it_starts' };
  }

  if (edits.minPax > edits.maxPax) return { problem: 'min_above_max' };

  if (edits.blackouts.length > MAX_BLACKOUTS) return { problem: 'too_many_blackouts' };

  const wrongWayRound = edits.blackouts.findIndex((period) => period.toDate < period.fromDate);

  if (wrongWayRound !== -1) {
    return { problem: 'blackout_ends_before_it_starts', blackoutIndex: wrongWayRound };
  }

  return null;
}

const SCHEDULE_MESSAGES: Readonly<Record<ScheduleProblem, string>> = {
  weekly_without_weekdays: 'Choose at least one day of the week this programme departs on.',
  season_ends_before_it_starts: 'The season cannot end before it starts.',
  min_above_max: 'The smallest group cannot be larger than the largest.',
  blackout_ends_before_it_starts: 'A closed period cannot end before it starts.',
  too_many_blackouts: `A programme may have at most ${String(MAX_BLACKOUTS)} closed periods.`,
};

/**
 * The refusal in `D51`'s one shape. No `default` on the switch, for the usual reason.
 *
 * `season_ends_before_it_starts` names `runsUntil` and not `runsFrom`: the end is the field the
 * planner typed last and the one they will change.
 */
export function scheduleFieldProblem(fault: ScheduleFault): { fields: FieldProblem[]; message: string } {
  const message = SCHEDULE_MESSAGES[fault.problem];

  const path = ((): string => {
    switch (fault.problem) {
      case 'weekly_without_weekdays':
        return 'weekdays';
      case 'season_ends_before_it_starts':
        return 'runsUntil';
      case 'min_above_max':
        return 'minPax';
      case 'blackout_ends_before_it_starts':
        return `blackouts.${String(fault.blackoutIndex ?? 0)}.toDate`;
      case 'too_many_blackouts':
        return 'blackouts';
    }
  })();

  return { ...fieldProblem(path, fault.problem, message), message };
}

/**
 * The schedule as it will be stored: the form's numbers, clamped the way the prototype clamps
 * them, so a value the DTO allowed but the engine cannot use never reaches a column.
 *
 * `MIN_HORIZON_DAYS` is `scheduleFrom`'s own clamp (`Math.max(7, …)`) and is applied here as
 * well, on purpose: a horizon of 0 written to the column would be silently read back as 7 and a
 * planner would see a number they did not save.
 */
export function tidySchedule(edits: ScheduleEdits): ScheduleEdits {
  const clamp = (value: number, low: number, high: number): number =>
    Math.min(Math.max(Math.round(value), low), high);

  return {
    ...edits,
    // Sorted and deduplicated, so Saturday chosen twice is one Saturday and the stored array
    // reads in week order rather than in the order the chips were tapped.
    weekdays: [...new Set(edits.weekdays)].filter((day) => day >= 0 && day <= 6).sort((a, b) => a - b),
    // The ceiling is `departure-edit.ts`'s, not a second copy of it: the seats a schedule hands
    // a new departure and the seats a planner may set on one are the same limit.
    seatsPerDeparture: clamp(edits.seatsPerDeparture, 1, MAX_SEATS_PER_DEPARTURE),
    cutoffHours: clamp(edits.cutoffHours, 0, MAX_CUTOFF_HOURS),
    horizonDays: clamp(edits.horizonDays, MIN_HORIZON_DAYS, MAX_HORIZON_DAYS),
    minPax: clamp(edits.minPax, 1, MAX_GROUP_SIZE),
    maxPax: clamp(edits.maxPax, 1, MAX_GROUP_SIZE),
    blackouts: edits.blackouts.map((period) => ({
      ...period,
      reason: period.reason === null || period.reason.trim() === '' ? null : period.reason.trim(),
    })),
  };
}
