import { z } from 'zod';

/**
 * What `POST /bookings` accepts.
 *
 * **No price, no total, no discount and no deposit.** The browser sends who is travelling, when,
 * and what extras they picked; every figure on the booking is worked out here (`D7`). A body that
 * carried a total would be a booking anybody could write their own price for.
 *
 * The ceilings are the quote's, for the same reason: the prototype's largest group of 12,
 * doubled, so a school party gets an answer and a script asking for 10,000 travellers does not get
 * to multiply anything.
 */

const MAX_TRAVELLERS = 24;
const MAX_ADDONS = 40;

export const createBookingBodySchema = z.object({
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
