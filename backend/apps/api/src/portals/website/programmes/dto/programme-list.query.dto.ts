import { z } from 'zod';

import { currencyCodeSchema } from '../../settings/dto/currency.query.dto.js';

/**
 * What `/programmes` accepts in its query string.
 *
 * Everything arrives as text and is coerced here, once, so nothing downstream handles the
 * string `"2"`. A value that cannot be read is a 400 with the field named, not a silent default
 * that quietly shows the visitor the wrong list.
 *
 * Each field carries its own `.describe()`, because that sentence is what a reader of the
 * contract — a person on the docs page, an API client, a generated SDK — is given. A filter
 * described only in a comment here is a bare name to all three of them.
 */
export const programmeListQuerySchema = z
  .object({
    /**
     * Checked as a slug rather than against a list, because the types are rows in
     * `programme_types` — a list here would have to be changed whenever one is added, and the
     * first version of this file copied a stale comment in the Prisma schema and rejected
     * `package`, which is the commonest type there is.
     */
    type: z
      .string()
      .regex(/^[a-z0-9-]+$/, 'type is a code, such as "day"')
      .optional()
      .describe("A programme type's code: `package`, `route` or `day` today.")
      .meta({ example: 'package' }),
    city: z
      .string()
      .regex(/^[a-z0-9-]+$/, 'city is a slug, such as "cairo"')
      .optional()
      .describe('A city slug. Keeps the programmes that visit that city.')
      .meta({ example: 'luxor' }),

    minPrice: z.coerce
      .number()
      .min(0)
      .max(1_000_000)
      .optional()
      .describe(
        'Lowest list price to return, in whole units of the listed currency, as a person would type them.',
      )
      .meta({ example: 300 }),
    maxPrice: z.coerce
      .number()
      .min(0)
      .max(1_000_000)
      .optional()
      .describe('Highest list price to return. Below `minPrice` it is a 422, not an empty list.')
      .meta({ example: 1200 }),

    minNights: z.coerce
      .number()
      .int()
      .min(0)
      .max(365)
      .optional()
      .describe('Shortest stay to return. A day tour is 0 nights.')
      .meta({ example: 3 }),
    maxNights: z.coerce
      .number()
      .int()
      .min(0)
      .max(365)
      .optional()
      .describe('Longest stay to return. Below `minNights` it is a 422.')
      .meta({ example: 7 }),

    search: z
      .string()
      .trim()
      .max(120)
      .optional()
      .describe(
        'Free text matched against the programme title and summary, in English and Arabic. Long enough for a sentence, short enough not to be a payload.',
      )
      .meta({ example: 'nile' }),
    featured: z
      .stringbool()
      .optional()
      .describe(
        '`true` keeps only the programmes the team has featured. Omitted, featured and ordinary programmes are returned alike.',
      )
      // A string, because everything in a query string is: `z.stringbool()` is what reads it.
      .meta({ example: 'true' }),

    limit: z.coerce
      .number()
      .int()
      .min(1)
      .max(60)
      .optional()
      .describe('How many programmes to return, 1 to 60. 12 if omitted.')
      .meta({ example: 12 }),
    offset: z.coerce
      .number()
      .int()
      .min(0)
      .optional()
      .describe('How many to skip, for the page after the first. `total` says how many there are in all.')
      .meta({ example: 0 }),

    /** Which currency to read the prices in. Omit it for the site default. */
    currency: currencyCodeSchema,
  })
  // A range the wrong way round returns nothing, and looks like a broken filter rather than a
  // typo. Saying so is cheaper than letting a visitor wonder.
  .refine((q) => q.minPrice === undefined || q.maxPrice === undefined || q.minPrice <= q.maxPrice, {
    message: 'minPrice must not be greater than maxPrice',
    path: ['minPrice'],
  })
  .refine((q) => q.minNights === undefined || q.maxNights === undefined || q.minNights <= q.maxNights, {
    message: 'minNights must not be greater than maxNights',
    path: ['minNights'],
  });

export type ProgrammeListQueryDto = z.infer<typeof programmeListQuerySchema>;
