import { z } from 'zod';

import { voucherCodeSchema } from './voucher-code.dto.js';

/**
 * What `POST /quotes` accepts.
 *
 * The same question `GET /programmes/:slug/quote` answers — who is travelling, when, and which
 * extras — and **nothing about money** (`D7`). The difference is what happens to the answer: the
 * GET prices a page and leaves nothing behind, this one writes the price down so a booking can be
 * compared against it (`D31 §1`, `TP-369`).
 *
 * It is a body and not a query string because this is a write. The ceilings are the quote's own,
 * for the same reason they are there: the prototype's largest group of 12, doubled, so a school
 * party gets an answer and a script asking for 10,000 travellers does not get to multiply
 * anything.
 */

const MAX_TRAVELLERS = 24;
const MAX_ADDONS = 40;

export const quoteBodySchema = z.object({
  programme: z
    .string()
    .regex(/^[a-z0-9-]+$/)
    .describe("The programme's slug, as the catalogue lists it.")
    .meta({ example: 'luxaswan5' }),
  date: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, 'A departure date is a calendar day, as 2027-03-06.')
    .nullable()
    .describe(
      'The departure day. Null quotes the standard price with no season applied, which is what ' +
        'a programme whose dates are arranged by hand is booked at.',
    )
    .meta({ example: '2027-03-06' }),
  adults: z.int().min(0).max(MAX_TRAVELLERS).describe('Travellers aged 12 and over.').meta({ example: 2 }),
  children: z
    .int()
    .min(0)
    .max(MAX_TRAVELLERS)
    .default(0)
    .describe('Charged only where the programme has a child rule; otherwise 0 is returned (D43).'),
  infants: z
    .int()
    .min(0)
    .max(MAX_TRAVELLERS)
    .default(0)
    .describe('Carried free, and never counted towards seats.'),
  singleRooms: z
    .int()
    .min(0)
    .max(MAX_TRAVELLERS)
    .default(0)
    .describe('Rooms for travellers not sharing. Never charged beyond the number of adults.'),
  addons: z
    .array(
      z.object({
        code: z.string().min(1).meta({ example: 'balloon' }),
        qty: z
          .int()
          .min(1)
          .max(MAX_TRAVELLERS)
          .optional()
          .describe('Travellers it is for. The whole group if omitted.'),
      }),
    )
    .max(MAX_ADDONS)
    .default([])
    .describe('The extras picked. A code this programme does not sell is ignored, as the quote ignores it.'),
  voucher: voucherCodeSchema
    .nullable()
    .default(null)
    .describe(
      'A voucher code, or null. It is part of what was agreed: a booking made against this ' +
        'quote has to send the same code, because dropping it prices higher (UC-B06).',
    ),
});

export type QuoteBodyDto = z.infer<typeof quoteBodySchema>;
