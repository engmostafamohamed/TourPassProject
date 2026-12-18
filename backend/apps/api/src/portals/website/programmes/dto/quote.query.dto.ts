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
  addons: z
    .string()
    .optional()
    .describe(
      'The extras picked, as codes separated by commas, each optionally with how many ' +
        'travellers it is for: `soundlight:2,insurance`. Omit the number and it is taken for ' +
        'the whole group, which is what the prototype does. A code this programme does not ' +
        'sell is ignored. The *night* an event add-on is for is not sent here — it does not ' +
        'change the price, and the booking is what records it.',
    )
    .meta({ example: 'soundlight:2,insurance' }),
});

/**
 * `soundlight:2,insurance` into picks.
 *
 * Kept out of the schema's own `transform` so the contract still publishes a plain string, which
 * is what a reader has to send. A pick with an unreadable quantity keeps the code and drops the
 * number: the group size is a better guess than refusing the whole request over a typo in one
 * extra.
 */
export function addonPicksFrom(value: string | undefined): { code: string; qty?: number }[] {
  if (!value) return [];

  return value
    .split(',')
    .map((part) => part.trim())
    .filter((part) => part !== '')
    .map((part) => {
      const [code, qty] = part.split(':', 2);
      const parsed = Number(qty);

      return Number.isInteger(parsed) && parsed > 0
        ? { code: code as string, qty: parsed }
        : { code: code as string };
    });
}

export type QuoteQueryDto = z.infer<typeof quoteQuerySchema>;
