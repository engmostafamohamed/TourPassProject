import { z } from 'zod';

import {
  DEPARTURE_STATUSES,
  MAX_SEATS_PER_DEPARTURE,
  WAITLIST_STATUSES,
} from '../../../../modules/availability/index.js';
import { programmeScheduleSchema } from './schedule.dto.js';

/**
 * The departures of one programme, as the back office reads and writes them — `UC-S04`.
 *
 * **Every status is listed and the public read lists none of the closed ones**, which is the same
 * row answered two ways on purpose, exactly as the programme list is (`TP-55`). The one person
 * who must see a closed date is the one who closed it; `ListDeparturesQuery` filters by
 * `isBookable` and this filters by nothing but the day.
 */

const departureStatus = z
  .enum(DEPARTURE_STATUSES)
  .describe(
    '`open` sells, `guaranteed` sells and promises the trip runs, `closed` stops it being sold ' +
      'while the travellers who already booked still travel.',
  )
  // An enum is the one kind of schema that **is** safe to name once and use on both sides: it has
  // no `additionalProperties` to differ over, so the input and the output really are one shape
  // (`ProgrammeCategory` is the same case, `TP-55`). Unnamed, orval writes `AdminDepartureStatus`
  // and `SaveDepartureStatus` — two names for three words.
  .meta({ id: 'DepartureStatus' });

/** A guide the planner may put on a date. The name is one string: `guides.name` is not translated. */
const guideOptionSchema = z
  .object({
    id: z.uuid(),
    name: z.string().describe('As the team writes it.'),
  })
  // Named, because it is read in one place and written in none, so there is no input shape to
  // clash with. Unnamed it generates as `AdminDeparturesGuidesItem`, which is a name nobody would
  // choose for a guide.
  .meta({ id: 'GuideOption' });

const adminDepartureSchema = z
  .object({
    id: z.uuid(),
    startDate: z.string().describe('The day it leaves, as YYYY-MM-DD.'),
    seats: z.number().int().describe('How many seats this date carries.'),
    seatsSold: z.number().int().describe('How many are sold. Seats may not be set below it (criterion 3).'),
    seatsLeft: z
      .number()
      .int()
      .describe(
        'What is actually free: the seats, less those sold, less those a live waitlist offer is ' +
          'holding (`TP-78`). It is the one definition of free and the page never computes it.',
      ),
    status: departureStatus,
    priceOverrideMinor: z
      .number()
      .int()
      .nullable()
      .describe("What one seat costs on this date, in minor units, or null for the programme's own price."),
    guideId: z.uuid().nullable(),
    guideName: z.string().nullable().describe('Resolved here so the table needs no second request.'),
    waiting: z
      .number()
      .int()
      .describe('How many parties are waiting or holding an offer, which is what the waitlist button shows.'),
    bookingClosesAt: z
      .string()
      .describe('When the cut-off falls, so a near date that is not selling explains itself.'),
    version: z
      .number()
      .int()
      .describe('Sent back with a save. Each departure has its own, independent of the programme.'),
  })
  .meta({ id: 'AdminDeparture' });

export const departuresResponseSchema = z
  .object({
    seatsPerDeparture: z
      .number()
      .int()
      .describe('What the schedule gives a new date, so the two halves of the screen agree.'),
    departures: z.array(adminDepartureSchema).describe('Today onwards, soonest first.'),
    schedule: programmeScheduleSchema,
    guides: z
      .array(guideOptionSchema)
      .describe(
        'Every active guide, so the row can offer them by name. Carried in this one read rather ' +
          'than asked for separately, the way the editor loads its four tabs at once (`D66`).',
      ),
  })
  .meta({ id: 'AdminDepartures' });

export type DeparturesResponseDto = z.infer<typeof departuresResponseSchema>;

export const departureVersion = z
  .number()
  .int()
  .min(1)
  .describe(
    'The version this row was read at. If somebody else has saved it since, the request is ' +
      'refused `VERSION_CONFLICT` and **nothing is written**.',
  );

export const saveDepartureBodySchema = z
  .object({
    version: departureVersion,
    seats: z
      .number()
      .int()
      .min(1)
      .max(MAX_SEATS_PER_DEPARTURE)
      .describe('The whole seat count, not a change to it.'),
    status: departureStatus,
    priceOverrideMinor: z
      .number()
      .int()
      .min(1)
      .nullable()
      .describe("Minor units, or null to charge the programme's own price."),
    guideId: z.uuid().nullable().describe('Who is leading it, or null for nobody yet.'),
  })
  .meta({ id: 'SaveDeparture' });

export type SaveDepartureBodyDto = z.infer<typeof saveDepartureBodySchema>;

export const savedDepartureResponseSchema = z
  .object({ version: z.number().int().describe('The version the row now holds.') })
  .meta({ id: 'SavedDeparture' });

export type SavedDepartureResponseDto = z.infer<typeof savedDepartureResponseSchema>;

export const addDepartureBodySchema = z
  .object({
    startDate: z
      .string()
      .regex(/^\d{4}-\d{2}-\d{2}$/u, 'Write the date as YYYY-MM-DD.')
      .describe('The day it leaves. It must not be in the past, and the programme must not already have it.'),
  })
  .meta({ id: 'AddDeparture', example: { startDate: '2027-03-14' } });

export type AddDepartureBodyDto = z.infer<typeof addDepartureBodySchema>;

export const addedDepartureResponseSchema = z
  .object({
    id: z.uuid(),
    startDate: z.string(),
    seats: z
      .number()
      .int()
      .describe('From the schedule, so a date added by hand matches the generated ones.'),
    version: z.number().int(),
  })
  .meta({ id: 'AddedDeparture' });

export type AddedDepartureResponseDto = z.infer<typeof addedDepartureResponseSchema>;

const waitlistRowSchema = z
  .object({
    id: z.uuid(),
    name: z.string(),
    email: z.email().describe('Carried here and on no public read: ringing the next party is the point.'),
    phone: z.string().nullable(),
    pax: z.number().int().describe('How many are travelling, which is what decides whether they fit.'),
    locale: z
      .string()
      .describe('The language they joined in, which is the language they are offered a seat in.'),
    status: z.enum(WAITLIST_STATUSES).meta({ id: 'WaitlistStatus' }),
    joinedAt: z.string().describe('When they joined. The list is in this order, and so is the offer job.'),
    offerExpiresAt: z
      .string()
      .nullable()
      .describe('When their held seats go back, or null if nothing is held.'),
  })
  .meta({ id: 'WaitlistRow' });

export const departureWaitlistResponseSchema = z
  .object({
    departureId: z.uuid(),
    startDate: z.string(),
    entries: z
      .array(waitlistRowSchema)
      .describe(
        'Oldest first — the order the offer job works down (criterion 4). Entries that were ' +
          'removed or whose offer lapsed stay in it, because one of them is the row a re-join ' +
          'revives: there is one entry per address per departure, ever.',
      ),
  })
  .meta({ id: 'DepartureWaitlist' });

export type DepartureWaitlistResponseDto = z.infer<typeof departureWaitlistResponseSchema>;
