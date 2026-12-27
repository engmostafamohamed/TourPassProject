import { z } from 'zod';

import { voucherCodeSchema } from './voucher-code.dto.js';

/**
 * A bound on the offer token, which is 43 characters of base64url from 32 random bytes.
 *
 * Generous rather than exact: an exact length in a request schema is a free oracle for anybody
 * probing the format, and the lookup is a hash comparison that a wrong length cannot pass
 * anyway. What it is really for is refusing a megabyte of text before it reaches the database.
 */
const OFFER_TOKEN_MAX = 200;

/**
 * What `POST /bookings` accepts.
 *
 * **No price, no total, no discount and no deposit.** The browser sends who is travelling, when,
 * what extras they picked and the **id of the quote it agreed to**; every figure on the booking is
 * worked out here (`D7`). A body that carried a total would be a booking anybody could write their
 * own price for; a body with no quote id would be one charged whatever the price happens to be at
 * the moment it arrives (`D31 §1`, `TP-369`).
 *
 * The ceilings are the quote's, for the same reason: the prototype's largest group of 12,
 * doubled, so a school party gets an answer and a script asking for 10,000 travellers does not get
 * to multiply anything.
 */

const MAX_TRAVELLERS = 24;
const MAX_ADDONS = 40;

export const createBookingBodySchema = z.object({
  quoteId: z
    .uuid()
    .describe(
      'The quote this booking was agreed at, from `POST /quotes`. The server prices again and ' +
        'compares: a price that has moved is refused with `QUOTE_CHANGED` and a fresh quote to ' +
        'accept, never charged silently (`D31 §1`). Required — a booking with no quote behind ' +
        'it is a booking nobody was shown a price for.',
    )
    .meta({ example: '0193f3b2-6c4a-7f10-9d2e-5a1b2c3d4e5f' }),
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
      'The departure day. Null only for a programme whose dates are arranged by hand; any ' +
        'other programme needs a date that has a departure, or the booking is refused.',
    )
    .meta({ example: '2027-03-06' }),
  adults: z.int().min(0).max(MAX_TRAVELLERS).describe('Travellers aged 12 and over.').meta({ example: 2 }),
  children: z.int().min(0).max(MAX_TRAVELLERS).default(0),
  infants: z
    .int()
    .min(0)
    .max(MAX_TRAVELLERS)
    .default(0)
    .describe('Carried free, and never counted towards seats.'),
  singleRooms: z.int().min(0).max(MAX_TRAVELLERS).default(0),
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
      'The voucher code the quote was agreed with, or null. It has to be the same code: the ' +
        'stored quote is compared field by field, so sending a different one — or none — is ' +
        'refused rather than priced again (UC-B06, TP-369).',
    ),
  offerToken: z
    .string()
    .min(1)
    .max(OFFER_TOKEN_MAX)
    .nullable()
    .default(null)
    .describe(
      'The waitlist offer this booking is claiming, out of the link in a "a seat is free on ' +
        'your date" email, or null. Those seats are held, so without it the party holding the ' +
        'offer is refused by its own hold; with it the hold is spent (UC-J03, TP-78).',
    ),
  lead: z
    .object({
      fullName: z
        .string()
        .min(1)
        .describe('The name a guide will greet them by.')
        .meta({ example: 'Sarah Whitfield' }),
      email: z
        .email()
        .describe('Where the confirmation and the invoice go.')
        .meta({ example: 'sarah@example.com' }),
      phone: z
        .string()
        .min(1)
        .describe(
          'An Egyptian mobile in any form a person writes it, or an international number with ' +
            'its country code. Stored in E.164, which is also how an existing account is found.',
        )
        .meta({ example: '01001234567' }),
    })
    .describe('The person we write to and call. Everything about the booking goes to these details.')
    .meta({ id: 'LeadTraveller' }),
  travellers: z
    .array(
      z.object({
        fullName: z.string().min(1).meta({ example: 'Mark Whitfield' }),
        ageGroup: z.enum(['adult', 'child', 'infant']),
      }),
    )
    .min(1)
    .max(MAX_TRAVELLERS * 2)
    .describe(
      'One per traveller, including the lead. The age groups must add up to `adults`, ' +
        '`children` and `infants`: a party of the right size with the wrong ages has been ' +
        'priced wrongly, and nothing further down would notice.',
    ),
});

export type CreateBookingBodyDto = z.infer<typeof createBookingBodySchema>;
