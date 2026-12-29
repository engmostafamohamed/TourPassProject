import { readFileSync } from 'node:fs';
import { join } from 'node:path';

import { describe, expect, it } from 'vitest';

import { ScheduleMode as PrismaScheduleMode } from '../../../generated/prisma/enums.js';
import { MIN_HORIZON_DAYS, SCHEDULE_MODES } from './schedule.js';
import {
  MAX_BLACKOUTS,
  MAX_CUTOFF_HOURS,
  MAX_GROUP_SIZE,
  MAX_HORIZON_DAYS,
  scheduleFieldProblem,
  scheduleProblem,
  tidySchedule,
  type ScheduleEdits,
} from './schedule-edit.js';

const edits = (over: Partial<ScheduleEdits> = {}): ScheduleEdits => ({
  mode: 'weekly',
  weekdays: [6],
  seatsPerDeparture: 16,
  cutoffHours: 48,
  runsFrom: null,
  runsUntil: null,
  horizonDays: 180,
  minPax: 1,
  maxPax: 12,
  paused: false,
  blackouts: [],
  ...over,
});

describe('TP-57 the modes come from the database', () => {
  /**
   * The same guard `booking.spec.ts`, `payment.spec.ts` and `departure-edit.spec.ts` carry, and
   * `schedule.ts` had none: `ScheduleMode` was a hand-written union, so a fifth mode added to
   * `availability.prisma` would be stored happily and understood by nothing here. The form that
   * offers the modes reads this list, so the two cannot drift either.
   */
  it('TP-57 lists exactly the schedule_mode enum', () => {
    expect([...SCHEDULE_MODES].sort()).toEqual(Object.values(PrismaScheduleMode).sort());
  });
});

describe('TP-57 what the schedule form refuses', () => {
  it('TP-57 takes a schedule that says nothing unusual', () => {
    expect(scheduleProblem(edits())).toBeNull();
  });

  describe('TP-57 criterion 1: the mode decides which fields matter', () => {
    it('refuses a weekly schedule with no weekday, because it would produce no date at all', () => {
      expect(scheduleProblem(edits({ weekdays: [] }))?.problem).toBe('weekly_without_weekdays');
    });

    it('allows a daily schedule with no weekday, because daily means all seven', () => {
      expect(scheduleProblem(edits({ mode: 'daily', weekdays: [] }))).toBeNull();
    });

    it('allows a dates schedule with no weekday: its dates are rows, added one at a time', () => {
      expect(scheduleProblem(edits({ mode: 'dates', weekdays: [] }))).toBeNull();
    });

    it('allows an on-request schedule with nothing filled in at all', () => {
      expect(scheduleProblem(edits({ mode: 'request', weekdays: [] }))).toBeNull();
    });

    it('does not refuse a dates schedule for having no future date, unlike the prototype', () => {
      // The prototype's dates live inside the schedule object, so it can check them here. Ours
      // are Departure rows, and a planner has to save the schedule before they can add the
      // first one — refusing it here would make the first save impossible. The publish gate is
      // where "has this programme a bookable date" belongs (TP-59).
      expect(scheduleProblem(edits({ mode: 'dates', weekdays: [] }))).toBeNull();
    });
  });

  describe('TP-57 the season window', () => {
    it('refuses a season that ends before it starts', () => {
      const fault = scheduleProblem(edits({ runsFrom: '2027-03-01', runsUntil: '2027-02-01' }));

      expect(fault?.problem).toBe('season_ends_before_it_starts');
    });

    it('allows a season of one day', () => {
      expect(scheduleProblem(edits({ runsFrom: '2027-03-01', runsUntil: '2027-03-01' }))).toBeNull();
    });

    it('allows one end on its own, which is the prototype\u2019s own condition', () => {
      expect(scheduleProblem(edits({ runsFrom: '2027-03-01', runsUntil: null }))).toBeNull();
      expect(scheduleProblem(edits({ runsFrom: null, runsUntil: '2027-03-01' }))).toBeNull();
    });

    it('names the end, because that is the field the planner typed last', () => {
      const fault = scheduleProblem(edits({ runsFrom: '2027-03-01', runsUntil: '2027-02-01' }));

      expect(scheduleFieldProblem(fault!).fields[0]?.path).toBe('runsUntil');
    });
  });

  describe('TP-57 the group size', () => {
    it('refuses a smallest group larger than the largest', () => {
      expect(scheduleProblem(edits({ minPax: 10, maxPax: 4 }))?.problem).toBe('min_above_max');
    });

    it('allows them to be equal, which is a fixed-size departure', () => {
      expect(scheduleProblem(edits({ minPax: 6, maxPax: 6 }))).toBeNull();
    });
  });

  describe('TP-57 the closed periods', () => {
    it('refuses a period that ends before it starts, and names the row', () => {
      const fault = scheduleProblem(
        edits({
          blackouts: [
            { fromDate: '2027-01-01', toDate: '2027-01-05', reason: null },
            { fromDate: '2027-05-10', toDate: '2027-05-01', reason: 'Ramadan' },
          ],
        }),
      );

      expect(fault?.problem).toBe('blackout_ends_before_it_starts');
      expect(fault?.blackoutIndex).toBe(1);
      expect(scheduleFieldProblem(fault!).fields[0]?.path).toBe('blackouts.1.toDate');
    });

    it('allows a period of one day', () => {
      const one = [{ fromDate: '2027-01-01', toDate: '2027-01-01', reason: null }];

      expect(scheduleProblem(edits({ blackouts: one }))).toBeNull();
    });

    it('refuses more periods than a form has any business posting', () => {
      const many = Array.from({ length: MAX_BLACKOUTS + 1 }, () => ({
        fromDate: '2027-01-01',
        toDate: '2027-01-02',
        reason: null,
      }));

      expect(scheduleProblem(edits({ blackouts: many }))?.problem).toBe('too_many_blackouts');
    });
  });

  describe('TP-57 tidying what will be stored', () => {
    it('sorts the weekdays and drops a duplicate', () => {
      expect(tidySchedule(edits({ weekdays: [6, 1, 6, 0] })).weekdays).toEqual([0, 1, 6]);
    });

    it('clamps the horizon up to the shortest one scheduleFrom will read back', () => {
      // A 0 written to the column would be silently read back as 7, so the planner would see a
      // number they did not save. Clamping here means the column holds what the screen shows.
      expect(tidySchedule(edits({ horizonDays: 0 })).horizonDays).toBe(MIN_HORIZON_DAYS);
      expect(tidySchedule(edits({ horizonDays: 9_999 })).horizonDays).toBe(MAX_HORIZON_DAYS);
    });

    it('clamps the cut-off and the group sizes', () => {
      expect(tidySchedule(edits({ cutoffHours: -5 })).cutoffHours).toBe(0);
      expect(tidySchedule(edits({ cutoffHours: 99_999 })).cutoffHours).toBe(MAX_CUTOFF_HOURS);
      expect(tidySchedule(edits({ maxPax: 9_999 })).maxPax).toBe(MAX_GROUP_SIZE);
      expect(tidySchedule(edits({ minPax: 0 })).minPax).toBe(1);
    });

    it('turns a blank reason into no reason, so the column is null rather than empty', () => {
      const tidied = tidySchedule(
        edits({ blackouts: [{ fromDate: '2027-01-01', toDate: '2027-01-02', reason: '   ' }] }),
      );

      expect(tidied.blackouts[0]?.reason).toBeNull();
    });
  });
});

describe('TP-57 the rules are the prototype\u2019s own', () => {
  // Read as text, the way `photos.spec.mts` keeps the photo maps equal to `tour-photos.js` and
  // `schedule-defaults.spec.ts` keeps the defaults equal to `pxSched`. `tourpass-admin.html`
  // cannot be imported: it is a page, and its logic class reaches for `window.TPData` as it
  // loads. If somebody changes one of these four conditions in the prototype, this fails and
  // the difference is a decision rather than a drift.
  const prototype = readFileSync(
    join(process.cwd(), '..', '..', '..', 'design', 'tourpass-admin.html'),
    'utf8',
  );

  it('TP-57 still refuses a weekly schedule with no weekday, as peErrors does', () => {
    expect(prototype).toContain("if (sc.mode === 'weekly' && !(sc.days || []).length)");
  });

  it('TP-57 still refuses a season the wrong way round, as peErrors does', () => {
    expect(prototype).toContain('if (sc.from && sc.until && sc.until < sc.from)');
  });

  it('TP-57 still refuses a smallest group above the largest, as peErrors does', () => {
    expect(prototype).toContain('if (num(sc.minPax) > num(sc.maxPax))');
  });

  it('TP-57 still refuses a closed period the wrong way round, as peErrors does', () => {
    expect(prototype).toContain('(sc.blackout || []).some((r) => r.from && r.to && r.to < r.from)');
  });
});
