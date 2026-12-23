import { z } from 'zod';

import { voucherCodeSchema } from '../../booking/dto/voucher-code.dto.js';
import { currencyCodeSchema } from '../../settings/dto/currency.query.dto.js';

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

  /**
   * The code typed into the form, if any. One definition for every endpoint that takes one, so
   * the price a page shows and the price a booking is agreed at cannot disagree over spelling.
   */
  voucher: voucherCodeSchema.optional(),

  /** Which currency to read the prices in. Omit it for the site default. */
  currency: currencyCodeSchema,
});

/**
 * `soundlight:2,insurance` into picks.
 *
 * Kept out of the schema's own `transform` so the contract still publishes a plain string, which
 * is what a reader has to send. A pick with an unreadable quantity keeps the code and drops the
 * number: the group size is a better guess than refusing the whole request over a typo in one
 * extra.
 *
 * **The first mention of a code wins and the rest are dropped.** `?addons=balloon,balloon` used to
 * return two identical lines and charge the balloon twice — `addonQuote` de-duplicates only
 * inside an exclusive group — and the page rendered two rows with the same React key. Nobody can
 * take the same extra twice: the quantity is what says how many people it is for.
 *
 * The list is also bounded. A thousand repeats would have produced a thousand lines in one
 * response, which is a cheap way to make the server do arithmetic all day.
 */
const MAX_PICKS = 40;

export function addonPicksFrom(value: string | undefined): { code: string; qty?: number }[] {
  if (!value) return [];

  const seen = new Set<string>();
  const picks: { code: string; qty?: number }[] = [];

  for (const part of value.split(',')) {
    const trimmed = part.trim();
    if (trimmed === '') continue;

    const [code, qty] = trimmed.split(':', 2);
    if (code === undefined || code === '' || seen.has(code)) continue;
    seen.add(code);

    const parsed = Number(qty);
    picks.push(Number.isInteger(parsed) && parsed > 0 ? { code, qty: parsed } : { code });

    if (picks.length === MAX_PICKS) break;
  }

  return picks;
}

export type QuoteQueryDto = z.infer<typeof quoteQuerySchema>;
