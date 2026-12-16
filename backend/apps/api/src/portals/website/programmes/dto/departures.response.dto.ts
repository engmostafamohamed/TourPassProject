import { z } from 'zod';

import type { Departures } from '../../../../modules/availability/index.js';

/**
 * What `GET /programmes/:slug/departures` answers with.
 *
 * Asked for separately from the programme itself because seats change while somebody reads the
 * page and the itinerary does not.
 */
export const departuresResponseSchema = z
  .object({
    onRequest: z
      .boolean()
      .describe('The dates are arranged by hand, so a page asks rather than lists. `items` is then empty.'),
    paused: z.boolean().describe('Dates exist but none is being sold.'),
    limits: z
      .object({
        minPax: z.int().describe('The smallest group the trip runs for.').meta({ example: 1 }),
        maxPax: z.int().describe('The largest group one booking may hold.').meta({ example: 12 }),
      })
      .describe('How large a booking may be, so the traveller counts stop in the right place.')
      .meta({ id: 'GroupLimits' }),
    groupProblem: z
      .enum(['below_minimum', 'above_maximum'])
      .nullable()
      .describe(
        'Why the `travellers` asked about may not book at all, whatever date they pick. Null ' +
          'when they may, and when no group was named. Separate from a date being full: this ' +
          'belongs beside the traveller counts, and sending them to try the next date would ' +
          'never end.',
      ),
    items: z.array(
      z
        .object({
          date: z.iso
            .date()
            .describe('A calendar day, not an instant: a trip date is a date (D12).')
            .meta({ example: '2027-03-06' }),
          seatsLeft: z.int().meta({ example: 9 }),
          full: z.boolean(),
          guaranteed: z.boolean().describe('Enough people have booked that it runs whatever happens next.'),
          bookable: z
            .boolean()
            .describe(
              'Still inside the booking window. Past the cut-off this is false and nothing is offered.',
            ),
          waitlistOpen: z.boolean(),
          fitsGroup: z
            .boolean()
            .nullable()
            .describe(
              'Room for the `travellers` asked about, and null when none was. The ceiling is ' +
                'the lower of the seats left and `limits.maxPax`, which is why the server ' +
                'answers it rather than the page.',
            ),
          priceOverrideMinor: z
            .int()
            .nullable()
            .describe("Minor units, when this date costs something other than the programme's base price."),
        })
        .meta({ id: 'Departure' }),
    ),
  })
  .meta({
    id: 'Departures',
    example: {
      onRequest: false,
      paused: false,
      limits: { minPax: 1, maxPax: 12 },
      groupProblem: null,
      items: [
        {
          date: '2027-03-06',
          seatsLeft: 9,
          full: false,
          guaranteed: true,
          bookable: true,
          waitlistOpen: false,
          fitsGroup: true,
          priceOverrideMinor: null,
        },
      ],
    },
  });

export type DeparturesResponseDto = z.infer<typeof departuresResponseSchema>;
export const DEPARTURES_RESPONSE_MATCHES_THE_QUERY: (d: Departures) => DeparturesResponseDto = (d) => d;
