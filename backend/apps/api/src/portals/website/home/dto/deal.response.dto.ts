import { z } from 'zod';

import type { DealOffer } from '../../../../modules/pricing/index.js';
import { translated } from '../../../../platform/http/index.js';

/**
 * What `GET /deals` answers with.
 *
 * Both prices are here, not just the percentage: "−18%" on its own tells a visitor nothing
 * about what they would pay, and the browser decides no money (`D7`). A deal that has finished,
 * been switched off or sold out at its discount is not in the list at all, so a page cannot
 * draw a countdown that has already run out.
 */
export const dealResponseSchema = z
  .object({
    programmeSlug: z.string().describe('The programme the deal is on.').meta({ example: 'cruise' }),
    programmeTitle: translated.describe('Its title, in both languages.'),
    offPct: z.number().describe('Per cent off the list price.').meta({ example: 18 }),
    endsAt: z.iso
      .datetime()
      .nullable()
      .describe(
        'When the price goes back up, in UTC, or null for a deal that runs until somebody ends ' +
          'it. A rolling deal reports null rather than a fresh countdown: a clock that never ' +
          'runs out is a claim about scarcity that is not true.',
      )
      .meta({ example: '2027-01-31T21:59:59.000Z' }),
    seatsLeft: z
      .int()
      .nullable()
      .describe('Seats left at this price, or null when the deal is not limited.')
      .meta({ example: 12 }),
    wasMinor: z.int().describe('The price before the deal, in minor units.').meta({ example: 78000 }),
    nowMinor: z
      .int()
      .describe('And after it. Rounded where the prototype rounds (D43).')
      .meta({ example: 64000 }),
    currency: z
      .string()
      .describe('ISO 4217. USD is the only one enabled at launch (D26).')
      .meta({ example: 'USD' }),
  })
  .meta({
    id: 'Deal',
    example: {
      programmeSlug: 'cruise',
      programmeTitle: { en: 'Nile Cruise, five days', ar: 'رحلة نيلية، خمسة أيام' },
      offPct: 18,
      endsAt: '2027-01-31T21:59:59.000Z',
      seatsLeft: 12,
      wasMinor: 78000,
      nowMinor: 64000,
      currency: 'USD',
    },
  });

export const dealListResponseSchema = z.array(dealResponseSchema).describe('The live deals, newest first.');

export type DealResponseDto = z.infer<typeof dealResponseSchema>;

/**
 * The contract says the same thing the pricing module says.
 *
 * `endsAt` is the one field that is not identical: the module holds a `Date` and the body
 * carries the ISO string JSON turns it into, so the check converts exactly that and nothing
 * else. A field added to `DealOffer` and forgotten here stops the build.
 */
export const DEAL_RESPONSE_MATCHES_THE_QUERY: (offer: DealOffer) => DealResponseDto = (offer) => ({
  ...offer,
  endsAt: offer.endsAt === null ? null : offer.endsAt.toISOString(),
});
