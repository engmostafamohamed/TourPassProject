import { z } from 'zod';

import type { MyTrip } from '../../../../modules/booking/index.js';
import { translated } from '../../../../platform/http/index.js';

const tripTravellerSchema = z
  .object({
    fullName: z.string().describe("The traveller's name as it was given at booking."),
    ageGroup: z
      .enum(['adult', 'child', 'infant'])
      .describe('Which price band they travel on, as `traveller_age_group` spells it.'),
  })
  .meta({ id: 'TripTraveller' });

/**
 * One extra on the trip, as it was charged.
 *
 * **What this does not carry is the point.** `booking_addons` keeps `cost_minor` — what the extra
 * costs TourPass — beside what it sold for, and the public quote published that field until the
 * `#45` review caught it. It is absent from the query's own shape, so it cannot be added back
 * here by accident.
 */
const tripAddonSchema = z
  .object({
    code: z.string().describe('The catalogue code, e.g. `balloon`.').meta({ example: 'balloon' }),
    name: translated.describe('What the extra is called.'),
    qty: z.int().describe('How many were bought. The unit decides what one is: a night, a person, a day.'),
    totalMinor: z.int().describe('What this line came to, in minor units of the booking currency.'),
    onDate: z
      .string()
      .nullable()
      .describe('The night it is for, `YYYY-MM-DD`, or null for an extra not sold by the night.'),
  })
  .meta({ id: 'TripAddon' });

/**
 * What `GET /trips/:ref` answers with: a customer's own booking (`UC-B10`).
 *
 * The money is three separate figures — total, paid and outstanding — rather than two and a
 * subtraction. `outstandingMinor` is the server's answer from the one rule that decides it
 * (`modules/booking/domain/balance.ts`), and a page that worked it out itself would be the
 * frontend deciding money.
 */
export const tripResponseSchema = z
  .object({
    ref: z.string().describe('The booking reference, as it appears in every email.').meta({
      example: 'TP-EG11-3201',
    }),
    status: z
      .enum(['held', 'pending_payment', 'confirmed', 'completed', 'cancelled'])
      .describe('Where the booking stands, as `booking_status` spells it.'),
    paymentStatus: z
      .enum(['awaiting', 'deposit_paid', 'paid', 'refunded'])
      .describe('How much of it has been paid for, as `booking_payment_status` spells it.'),
    programmeSlug: z
      .string()
      .describe('The programme booked, so the page can link back to it.')
      .meta({ example: 'cairo4' }),
    programmeTitle: translated.describe('What the programme is called.'),
    startDate: z.string().describe('The first day of the trip, `YYYY-MM-DD` in Cairo.'),
    endDate: z.string().describe('The last day, `YYYY-MM-DD` in Cairo.'),
    adults: z.int().describe('Adults travelling.'),
    children: z
      .int()
      .describe('Children travelling. They take a seat whether or not they are charged (`D48`).'),
    infants: z.int().describe('Infants travelling.'),
    singleRooms: z.int().describe('Single rooms asked for.'),
    travellers: z
      .array(tripTravellerSchema)
      .describe('Everyone on the booking, in the order they were entered — the lead traveller first.'),
    addons: z.array(tripAddonSchema).describe('The extras bought, in the order they were priced.'),
    currency: z
      .string()
      .length(3)
      .describe('The currency the booking was agreed in.')
      .meta({ example: 'USD' }),
    totalMinor: z.int().describe('The agreed price of the whole trip, in minor units.'),
    paidMinor: z.int().describe('What has been received so far, in minor units.'),
    outstandingMinor: z.int().describe('What is still owed, in minor units. Never below zero.'),
    balanceDueOn: z
      .string()
      .nullable()
      .describe(
        'The day the rest falls due, `YYYY-MM-DD`, or null for a booking that owes nothing by a date.',
      ),
    canCancel: z
      .boolean()
      .describe(
        'Whether self-service cancellation is offered for this trip. False once it has started, ' +
          'and for one already cancelled or completed. The server decides, so a page never ' +
          'compares dates itself — and `POST /trips/{ref}/cancel` refuses it again regardless.',
      ),
  })
  .meta({ id: 'Trip' });

/**
 * A body this contract describes is a body the query actually returns.
 *
 * The same guard the sessions DTO carries: a field renamed on one side and not the other stops
 * compiling, rather than quietly leaving the contract describing a trip nobody is sent.
 */
export type TripResponseDto = z.infer<typeof tripResponseSchema>;
export const TRIP_RESPONSE_MATCHES_THE_QUERY: (trip: MyTrip) => Record<keyof TripResponseDto, unknown> = (
  trip,
) => trip;
