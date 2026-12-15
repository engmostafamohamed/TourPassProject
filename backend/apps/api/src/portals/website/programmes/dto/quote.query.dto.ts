import { z } from 'zod';

/**
 * What `/programmes/:slug/quote` accepts in its query string.
 *
 * Who is travelling and when, and nothing about money. The browser sends no price, no discount
 * and no total (D7); a quote that took a figure from the query string would be a quote anybody
 * could write for themselves.
 *
 * The ceilings are the prototype's maximum group of 12, doubled, so a school trip gets an
 * answer and a script asking for 10,000 travellers does not get to multiply anything.
 */

const MAX_TRAVELLERS = 24;

/** A calendar day, `2027-03-06`. Trip dates are dates, not instants (D12). */
const departureDate = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, 'A departure date is a calendar day, as 2027-03-06.')
  .refine((value) => !Number.isNaN(Date.parse(`${value}T00:00:00.000Z`)), 'That is not a real date.');

export const quoteQuerySchema = z.object({
  date: departureDate
    .optional()
    .describe('The departure day. Omitted, the standard price is quoted with no season applied.')
    .meta({ example: '2027-03-06' }),
  // One adult by default: a page that asks "what does this cost" without saying for whom is
  // asking the price of a seat, which is what the prototype answers too.
  adults: z.coerce
    .number()
    .int()
    .min(0)
    .max(MAX_TRAVELLERS)
    .optional()
    .describe('Travellers aged 12 and over. One if omitted.')
    .meta({ example: 2 }),
  children: z.coerce
    .number()
    .int()
    .min(0)
    .max(MAX_TRAVELLERS)
    .optional()
    .describe('Charged only where the programme has a child rule; otherwise 0 is returned (D43).')
    .meta({ example: 0 }),
  infants: z.coerce
    .number()
    .int()
    .min(0)
    .max(MAX_TRAVELLERS)
    .optional()
    .describe('Carried free, and never counted towards seats.')
    .meta({ example: 0 }),
  singleRooms: z.coerce
    .number()
    .int()
    .min(0)
    .max(MAX_TRAVELLERS)
    .optional()
    .describe('Rooms for travellers not sharing. Never charged beyond the number of adults.')
    .meta({ example: 0 }),
});

export type QuoteQueryDto = z.infer<typeof quoteQuerySchema>;
