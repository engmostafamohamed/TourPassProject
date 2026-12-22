import { z } from 'zod';

import { currencyCodeSchema } from '../../settings/dto/currency.query.dto.js';

/**
 * What `/programmes/:slug/departures` accepts in its query string.
 *
 * An object with one key rather than a bare number, so the contract is derived from the schema
 * instead of written beside it. The bare schema it replaces was published as a **required**
 * parameter, which it never was — a reader of the contract was told to send a `limit` the
 * endpoint is happy without.
 *
 * The traveller ceiling is the quote's, for the same reason: the prototype's largest group of
 * 12, doubled, so a school party gets an answer and a script asking for 10,000 does not.
 */

const MAX_TRAVELLERS = 24;
export const departureListQuerySchema = z.object({
  limit: z.coerce
    .number()
    .int()
    .min(1)
    .max(60)
    .optional()
    .describe('How many dates to return. Twelve if omitted, and sixty however much more is asked for.')
    .meta({ example: 12 }),
  travellers: z.coerce
    .number()
    .int()
    .min(0)
    .max(MAX_TRAVELLERS)
    .optional()
    .describe(
      'Everyone who takes a seat: adults and charged children, never infants. Given it, each ' +
        'date says whether it has room for them and `groupProblem` says whether the group may ' +
        'book at all. Omitted, both are null — the list is the raw one.',
    )
    .meta({ example: 2 }),

  /** Which currency to read the prices in. Omit it for the site default. */
  currency: currencyCodeSchema,
});

export type DepartureListQueryDto = z.infer<typeof departureListQuerySchema>;
