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
      items: [
        {
          date: '2027-03-06',
          seatsLeft: 9,
          full: false,
          guaranteed: true,
          bookable: true,
          waitlistOpen: false,
          priceOverrideMinor: null,
        },
      ],
    },
  });

export type DeparturesResponseDto = z.infer<typeof departuresResponseSchema>;
export const DEPARTURES_RESPONSE_MATCHES_THE_QUERY: (d: Departures) => DeparturesResponseDto = (d) => d;
