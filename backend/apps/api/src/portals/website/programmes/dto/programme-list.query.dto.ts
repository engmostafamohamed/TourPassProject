import { z } from 'zod';

/**
 * What `/programmes` accepts in its query string.
 *
 * Everything arrives as text and is coerced here, once, so nothing downstream handles the
 * string `"2"`. A value that cannot be read is a 400 with the field named, not a silent default
 * that quietly shows the visitor the wrong list.
 */
export const programmeListQuerySchema = z
  .object({
    /**
     * A programme type's code: `package`, `route` or `day` today. Checked as a slug rather
     * than against a list, because the types are rows in `programme_types` — a list here
     * would have to be changed whenever one is added, and the first version of this file
     * copied a stale comment in the Prisma schema and rejected `package`, which is the
     * commonest type there is.
     */
    type: z
      .string()
      .regex(/^[a-z0-9-]+$/, 'type is a code, such as "day"')
      .optional(),
    city: z
      .string()
      .regex(/^[a-z0-9-]+$/, 'city is a slug, such as "cairo"')
      .optional(),

    // Whole units of the listed currency, as a person would type them.
    minPrice: z.coerce.number().min(0).max(1_000_000).optional(),
    maxPrice: z.coerce.number().min(0).max(1_000_000).optional(),

    minNights: z.coerce.number().int().min(0).max(365).optional(),
    maxNights: z.coerce.number().int().min(0).max(365).optional(),

    // Long enough for a sentence, short enough not to be a payload.
    search: z.string().trim().max(120).optional(),
    featured: z.stringbool().optional(),

    limit: z.coerce.number().int().min(1).max(60).optional(),
    offset: z.coerce.number().int().min(0).optional(),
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
