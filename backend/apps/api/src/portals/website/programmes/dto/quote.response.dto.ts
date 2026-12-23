import { z } from 'zod';

import type { ProgrammeQuote } from '../../../../modules/pricing/index.js';
import { VOUCHER_REFUSALS } from '../../../../modules/promotions/index.js';

/**
 * What `GET /programmes/:slug/quote` answers with: the price, and how it was reached.
 *
 * Every number is the server's (`D7`). The browser sends who is travelling and when, never a
 * total, a discount or a price — and each rule's effect is returned separately so a page can
 * show the visitor what came off and why, rather than one figure to be taken on trust.
 *
 * Nothing here is stored. A quote on a page is not a promise; the booking prices again from the
 * same rules, and `TP-369` adds the stored quote a booking is made against.
 */
export const quoteResponseSchema = z
  .object({
    date: z.iso
      .date()
      .nullable()
      .describe("The departure quoted, or null for the programme's standard price."),
    currency: z.string().meta({ example: 'USD' }),
    rate: z
      .number()
      .describe('What the amounts were priced at. 1 while USD is the only currency enabled (D26).'),

    adults: z.int().meta({ example: 2 }),
    children: z
      .int()
      .describe('Children **charged**. 0 on a programme with no child rule, whatever was asked for (D43).'),
    infants: z.int(),
    singleRooms: z.int(),
    pax: z.int().describe('Everyone counted towards seats and group tiers.'),

    listPriceMinor: z.int().describe("The programme's base price, before any rule.").meta({ example: 42000 }),
    adultFullMinor: z.int().describe('One adult, before the group tier and the deal.'),
    adultMinor: z.int().describe('One adult, after them.'),
    childFullMinor: z.int(),
    childMinor: z.int(),
    childAges: z
      .object({ from: z.int().meta({ example: 2 }), to: z.int().meta({ example: 11 }) })
      .nullable()
      .describe(
        'The ages a child falls between, inclusive, and null on a programme that charges no ' +
          "child price. A page cannot ask a child's age without knowing which ages make a " +
          'child here; below `from` a traveller is an infant and travels free.',
      ),

    seasonPct: z.number().describe('Per cent the season added or took off.'),
    tierPct: z.number().describe('Per cent the group size took off.'),
    dealOffPct: z.number().describe('Per cent the running deal took off.'),
    perVehicle: z
      .boolean()
      .describe('The trip is sold by the vehicle, so `adultMinor` is a share of one and not a price.'),
    vehicles: z.int(),

    tripMinor: z.int().describe('Everyone, before the single supplement.'),
    singleSupplementMinor: z.int(),
    beforeDiscountMinor: z.int().describe('The trip total before the deal came off.'),
    addons: z
      .array(
        z
          .object({
            code: z.string().meta({ example: 'soundlight' }),
            unit: z.enum([
              'per_person',
              'per_group',
              'per_day',
              'per_night',
              'per_person_per_day',
              'per_person_per_night',
            ]),
            qty: z.int().describe('Travellers charged for. 1 for anything not priced per person.'),
            days: z.int().describe('Days or nights charged for. 1 for anything not priced by time.'),
            totalMinor: z.int(),
          })
          .meta({ id: 'AddonLine' }),
      )
      .describe('The extras picked, priced line by line, in the order they were picked.'),
    addonsMinor: z
      .int()
      .describe(
        'What the extras come to. **The deal does not come off them** — the prototype adds the ' +
          'extras after the per-head price has had every discount, because a discount is on the ' +
          "trip and not on somebody's hotel room.",
      ),
    voucher: z
      .object({
        code: z.string().describe('The code as it is stored, so a page can show it as it was issued.'),
        applied: z.boolean(),
        refusal: z
          .enum(VOUCHER_REFUSALS)
          .nullable()
          .describe(
            'Why it was not applied, or null when it was. `not_found` is an unknown code, ' +
              '`inactive` one that is switched off, `expired` one past its last day, `used_up` ' +
              'one that has reached its limit, `wrong_programme` one issued for another trip, ' +
              'and `scope_not_supported` one this version cannot evaluate (`D52`).',
          ),
        discountMinor: z
          .int()
          .describe('What it takes off, in `currency`. 0 whenever `refusal` is set.')
          .meta({ example: 7600 }),
      })
      .meta({ id: 'QuotedVoucher' })
      .nullable()
      .describe(
        'The code asked about and what became of it, or null when none was sent. **A code that ' +
          'cannot be used is reported here, not refused**: a visitor who mistypes one must still ' +
          "see the trip's real total, and a 422 would leave the page with neither a price nor a " +
          'reason (`UC-B06`). It comes off the trip and never off the extras.',
      ),
    totalMinor: z
      .int()
      .describe('Everything, extras included — what the booking will charge, and what the deposit is of.')
      .meta({ example: 76000 }),

    depositPct: z.int().meta({ example: 20 }),
    depositMinor: z.int().describe('What confirms the seats.').meta({ example: 15200 }),
    balanceMinor: z.int(),
    balanceDueOn: z.iso
      .date()
      .nullable()
      .describe(
        'The day the rest is due, as a Cairo day, or null until a departure is chosen. Computed ' +
          'from `cairoDay()` and not from a UTC timestamp, which dated it a day early for part ' +
          'of every evening (D12).',
      ),
    balanceDueNow: z
      .boolean()
      .describe('The departure is nearer than the balance window, so the rest is due straight away.'),

    deal: z
      .object({
        offPct: z.number(),
        endsAt: z.iso.datetime().nullable().describe('Null on a deal with no end date.'),
        seatsLeft: z.int().nullable(),
      })
      .nullable()
      .describe('Null when no deal is running.'),
    departure: z
      .object({ seatsLeft: z.int(), guaranteed: z.boolean() })
      .nullable()
      .describe('Null when no date was asked about.'),
  })
  .meta({ id: 'Quote' });

export type QuoteResponseDto = z.infer<typeof quoteResponseSchema>;
export const QUOTE_RESPONSE_MATCHES_THE_QUERY: (q: ProgrammeQuote) => QuoteResponseDto = (q) => q;
