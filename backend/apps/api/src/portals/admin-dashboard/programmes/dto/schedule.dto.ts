import { z } from 'zod';

import {
  MAX_BLACKOUTS,
  MAX_CUTOFF_HOURS,
  MAX_GROUP_SIZE,
  MAX_HORIZON_DAYS,
  MAX_SEATS_PER_DEPARTURE,
  SCHEDULE_MODES,
} from '../../../../modules/availability/index.js';
import { programmeVersion } from './upsert-programme.dto.js';

/**
 * How a programme's dates are generated — `UC-S04`, criterion 1.
 *
 * **The field names are the schedule row's own**, which are the prototype's
 * (`design/tp-store.js`'s `pxSched`) with the two it spells differently: `cutoffH` is
 * `cutoffHours` and `horizon` is `horizonDays`, because `scheduleFrom` has read them under those
 * names since `TP-35` and a form that wrote the short spellings would store a schedule
 * `isBookable` cannot see — the `freeH` trap of `D66` ruling 8, the other way round.
 *
 * The mode decides which of the rest matter, and **nothing here enforces that**: `weekly` reads
 * `weekdays` and `daily` ignores them, so a programme switched from weekly to daily keeps the
 * weekdays it had and gets them back if it is switched again. Clearing them on save would throw
 * away a choice the planner is likely still making.
 */

/** A day, as a `date` column holds one and as an `<input type="date">` sends one. */
const day = (what: string): z.ZodString =>
  z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/u, 'Write the date as YYYY-MM-DD.')
    .describe(what);

/**
 * A stretch of days the programme does not run.
 *
 * Inlined rather than named, for the reason `policies.dto.ts` gives: a named model cannot be
 * shared between a request body and a response, and this is used once on each side.
 */
const blackoutSchema = () =>
  z.object({
    fromDate: day('The first day it does not run, inclusive.'),
    toDate: day('The last day it does not run, inclusive. The same day as `fromDate` is one day.'),
    reason: z
      .string()
      .max(200)
      .nullable()
      .describe('Why, for the planner who reads it in a year — Ramadan, a closure, a festival.'),
  });

const scheduleFields = () => ({
  mode: z
    .enum(SCHEDULE_MODES)
    .describe(
      '`weekly` runs on the chosen weekdays, `daily` every day, `dates` only the dates entered ' +
        'one by one on this screen, and `request` generates nothing at all — the programme is ' +
        'sold by asking.',
    ),
  weekdays: z
    .array(z.number().int().min(0).max(6))
    .max(7)
    .describe('Which days of the week it runs, 0 for Sunday. Read in `weekly` mode and kept in the others.'),
  seatsPerDeparture: z
    .number()
    .int()
    .min(1)
    .max(MAX_SEATS_PER_DEPARTURE)
    .describe('How many seats a newly generated date carries. It does not change a date that exists.'),
  cutoffHours: z
    .number()
    .int()
    .min(0)
    .max(MAX_CUTOFF_HOURS)
    .describe('How long before departure booking closes.'),
  runsFrom: day('The season opens on this day.').nullable(),
  runsUntil: day('The season closes on this day.').nullable(),
  horizonDays: z
    .number()
    .int()
    .min(1)
    .max(MAX_HORIZON_DAYS)
    .describe('How far ahead dates are generated, counted from today — so it refills every night.'),
  minPax: z.number().int().min(1).max(MAX_GROUP_SIZE).describe('The smallest party that may book.'),
  maxPax: z.number().int().min(1).max(MAX_GROUP_SIZE).describe('The largest party that may book one date.'),
  paused: z
    .boolean()
    .describe('Stops new dates being generated without closing the ones that exist or hiding the programme.'),
  blackouts: z
    .array(blackoutSchema())
    .max(MAX_BLACKOUTS)
    .describe(
      'Stretches it does not run. A date already generated inside one keeps its row and stops selling.',
    ),
});

const SCHEDULE_EXAMPLE = {
  mode: 'weekly',
  weekdays: [0, 2, 4],
  seatsPerDeparture: 16,
  cutoffHours: 12,
  runsFrom: null,
  runsUntil: null,
  horizonDays: 180,
  minPax: 1,
  maxPax: 12,
  paused: false,
  blackouts: [{ fromDate: '2027-03-10', toDate: '2027-03-12', reason: 'Guide unavailable' }],
} as const;

/**
 * **The same fields under two ids on purpose**, which is `TP-55`'s finding and not a copy.
 *
 * A named model cannot be shared between a request body and a response: `z.toJSONSchema` drops
 * `additionalProperties: false` on the input side and keeps it on the output side, so the two are
 * genuinely different shapes and the contract builder refuses two shapes under one id. Both are
 * built from one `scheduleFields()`, so a field added to the form arrives on both sides at once.
 */
export const scheduleEditsSchema = z
  .object(scheduleFields())
  .meta({ id: 'ScheduleEdits', example: SCHEDULE_EXAMPLE });

export const programmeScheduleSchema = z
  .object(scheduleFields())
  .describe('When the programme departs, in the shape the save takes back.')
  .meta({ id: 'ProgrammeSchedule', example: SCHEDULE_EXAMPLE });

export const saveScheduleBodySchema = z
  .object({ version: programmeVersion, schedule: scheduleEditsSchema })
  .meta({ id: 'SaveSchedule' });

export type SaveScheduleBodyDto = z.infer<typeof saveScheduleBodySchema>;

export const savedScheduleResponseSchema = z
  .object({
    version: z.number().int().describe('The version the programme row now holds.'),
    departuresCreated: z
      .number()
      .int()
      .describe(
        'How many dates this save brought into existence, so the planner is told rather than ' +
          'left to count. Generation only ever adds (`TP-97`), so a narrowed schedule reports 0 ' +
          'and the dates it no longer calls for keep their rows and stop selling.',
      ),
  })
  .meta({ id: 'SavedSchedule' });

export type SavedScheduleResponseDto = z.infer<typeof savedScheduleResponseSchema>;
