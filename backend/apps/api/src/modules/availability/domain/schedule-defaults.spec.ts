import { readFileSync } from 'node:fs';
import { join } from 'node:path';

import { describe, expect, it } from 'vitest';

import {
  DEFAULT_SEATS_PER_DEPARTURE,
  MIN_HORIZON_DAYS,
  SCHEDULE_DEFAULTS,
  scheduleFrom,
  type ScheduleRow,
} from './schedule.js';
import { FALLBACK_MAX_PAX } from './group-size.js';

/**
 * `TP-97`: the schedule defaults, kept equal to the two files that are allowed to state them.
 *
 * Every one of the twelve seeded programmes takes these defaults, because the prototype
 * configures no schedule at all. So a number that drifts here is not a corner case — it is the
 * whole catalogue departing on different days.
 *
 * Two guards, each against a different kind of drift:
 *
 * 1. **Against the prototype.** `design/tp-store.js` is read as *text* and `pxSched`'s own
 *    numbers are lifted out of it. It cannot be imported — it reaches for `window.TPData` the
 *    moment it loads — which is the same reason `photos.spec.mts` reads `tour-photos.js` as
 *    text. The prototype is the specification (`CLAUDE.md`), so this fails if we drift from it.
 *
 * 2. **Against the database.** `availability.prisma`'s `@default(...)` values are read the same
 *    way. A column default and a domain default that disagree are two different products: one
 *    answers a programme whose row was created without naming the field, the other answers one
 *    with no row at all, and nothing tells you which you are looking at.
 */

// `process.cwd()` is `backend/apps/api`, the way `openapi.contract.spec.ts` finds the contracts
// it reads. Not `import.meta.url`: a spec under `src/` compiles to CommonJS, where it is an error.
const API = process.cwd();
const prototype = readFileSync(join(API, '..', '..', '..', 'design', 'tp-store.js'), 'utf8');
const schema = readFileSync(join(API, 'prisma', 'schema', 'availability.prisma'), 'utf8');

/** The body of `pxSched`, which is the only function that states a schedule default. */
const pxSched = prototype.slice(
  prototype.indexOf('function pxSched('),
  prototype.indexOf('function pxSold('),
);

/**
 * A `pxNum(s.<field>, <day> : <other>)` pair out of `pxSched`.
 *
 * The prototype writes every type-dependent default as the same ternary — `pxNum(s.cutoffH, day
 * ? 12 : 48)` — so one reader covers all of them, and a renamed field fails loudly instead of
 * matching nothing and passing.
 */
function prototypeDefault(field: string): { day: number; package: number } {
  const match = new RegExp(`pxNum\\(s\\.${field},\\s*day \\? (\\d+) : (\\d+)\\)`).exec(pxSched);
  const [, day, other] = match ?? [];
  if (day === undefined || other === undefined) {
    throw new Error(`pxSched no longer writes a day/other default for s.${field}`);
  }

  return { day: Number(day), package: Number(other) };
}

/** The `@default(...)` on one field of the `Schedule` model. */
function schemaDefault(field: string): string {
  const model = schema.slice(schema.indexOf('model Schedule {'), schema.indexOf('model BlackoutPeriod {'));
  const value = new RegExp(`^\\s*${field}\\s+\\S+\\s+@default\\(([^)]*)\\)`, 'm').exec(model)?.[1];
  if (value === undefined) {
    throw new Error(`Schedule.${field} no longer carries an @default in availability.prisma`);
  }

  return value;
}

describe('TP-97 the defaults match design/tp-store.js', () => {
  it.each(['cutoffHours', 'horizonDays'] as const)('%s', (field) => {
    const inPrototype = prototypeDefault(field === 'cutoffHours' ? 'cutoffH' : 'horizon');

    expect(SCHEDULE_DEFAULTS.day[field]).toBe(inPrototype.day);
    expect(SCHEDULE_DEFAULTS.package[field]).toBe(inPrototype.package);
  });

  it('a day trip departs daily and a package weekly', () => {
    // `(day ? 'daily' : 'weekly')` and `(day ? [0,1,2,3,4,5,6] : [6])`, both in pxSched.
    expect(pxSched).toContain("(day ? 'daily' : 'weekly')");
    expect(pxSched).toContain('(day ? [0, 1, 2, 3, 4, 5, 6] : [6])');

    expect(SCHEDULE_DEFAULTS.day.mode).toBe('daily');
    expect(SCHEDULE_DEFAULTS.package.mode).toBe('weekly');
    expect(SCHEDULE_DEFAULTS.day.weekdays).toEqual([0, 1, 2, 3, 4, 5, 6]);
    expect(SCHEDULE_DEFAULTS.package.weekdays).toEqual([6]);
  });

  it('sixteen seats, and the horizon never shorter than a week', () => {
    expect(pxSched).toContain('pxNum(s.seats, p.seats || 16)');
    expect(pxSched).toContain('Math.max(7, pxNum(s.horizon');

    expect(DEFAULT_SEATS_PER_DEPARTURE).toBe(16);
    expect(MIN_HORIZON_DAYS).toBe(7);
  });

  it('one booking holds twelve people at most', () => {
    // The same number `groupLimitsOf` falls back to, and the one the prototype's `+` buttons stop
    // at. It lives in group-size.ts; this asserts the prototype still says so.
    expect(pxSched).toContain('maxPax: Math.max(1, pxNum(s.maxPax, 12))');
    expect(FALLBACK_MAX_PAX).toBe(12);
  });
});

describe('TP-97 the column defaults agree with the domain', () => {
  it('a row created without a maximum allows what a programme with no row allows', () => {
    // These were 16 and 12 until TP-97. A programme whose schedule row was created without
    // naming maxPax sold sixteen seats to one booking; one with no row at all sold twelve.
    expect(Number(schemaDefault('maxPax'))).toBe(FALLBACK_MAX_PAX);
  });

  it('seats, the cut-off and the horizon take the package defaults', () => {
    // A column default cannot depend on the programme's type, so it takes the longer trip's —
    // the safer of the two, since a package's cut-off and horizon are the wider window.
    expect(Number(schemaDefault('seatsPerDeparture'))).toBe(DEFAULT_SEATS_PER_DEPARTURE);
    expect(Number(schemaDefault('cutoffHours'))).toBe(SCHEDULE_DEFAULTS.package.cutoffHours);
    expect(Number(schemaDefault('horizonDays'))).toBe(SCHEDULE_DEFAULTS.package.horizonDays);
  });

  it('a row created without a mode departs, rather than departing never', () => {
    // It was `dates`, which generates nothing: a programme created by the admin without a mode
    // would have been published with no date on it and nothing saying why.
    expect(schemaDefault('mode')).toBe(SCHEDULE_DEFAULTS.package.mode);
  });
});

describe('TP-97 reading a schedule row', () => {
  const row: ScheduleRow = {
    mode: 'weekly',
    weekdays: [6],
    seatsPerDeparture: 16,
    cutoffHours: 48,
    runsFrom: null,
    runsUntil: null,
    horizonDays: 180,
    paused: false,
  };

  it('a programme with no row takes its type\u2019s defaults', () => {
    expect(scheduleFrom(null, 'day')).toMatchObject({
      mode: 'daily',
      weekdays: [0, 1, 2, 3, 4, 5, 6],
      cutoffHours: 12,
      horizonDays: 60,
    });
    expect(scheduleFrom(null, 'package')).toMatchObject({ mode: 'weekly', weekdays: [6], cutoffHours: 48 });
  });

  it('a route is a package, not a day trip', () => {
    // There are three types and only two sets of defaults: `route` is a multi-day trip.
    expect(scheduleFrom(null, 'route')).toEqual(scheduleFrom(null, 'package'));
  });

  it('keeps what the row says', () => {
    expect(scheduleFrom({ ...row, weekdays: [1, 3], cutoffHours: 6 }, 'package')).toMatchObject({
      weekdays: [1, 3],
      cutoffHours: 6,
    });
  });

  it.each([
    ['not an array', 'tuesday'],
    ['empty', []],
    ['out of range', [7, -1, 99]],
    ['not numbers', ['a', null]],
  ])('falls back to the default weekdays when the column is %s', (_why, stored) => {
    // The column is `Json`: it holds whatever was last written to it. A weekly programme whose
    // weekdays cannot be read would otherwise generate no date and look merely unpopular.
    expect(scheduleFrom({ ...row, weekdays: stored }, 'package').weekdays).toEqual([6]);
  });

  it('keeps each weekday once, however often it is listed', () => {
    expect(scheduleFrom({ ...row, weekdays: [2, 2, 5, 2] }, 'package').weekdays).toEqual([2, 5]);
  });

  it('clamps the prototype\u2019s own floors', () => {
    const clamped = scheduleFrom(
      { ...row, seatsPerDeparture: 0, cutoffHours: -5, horizonDays: 1 },
      'package',
    );

    expect(clamped.seatsPerDeparture).toBe(1);
    expect(clamped.cutoffHours).toBe(0);
    expect(clamped.horizonDays).toBe(MIN_HORIZON_DAYS);
  });
});
