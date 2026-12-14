import { z } from 'zod';

/**
 * What `/places` accepts in its query string.
 *
 * An object with one key rather than a bare string, so the contract can be derived from it the
 * same way `/programmes`' is: `ApiQueriesFrom` reads an object's properties, and a schema that
 * is not one would have to be documented by hand and could then drift from what is enforced.
 */
export const placeListQuerySchema = z.object({
  city: z
    .string()
    .trim()
    .min(1)
    .max(80)
    .regex(/^[a-z0-9-]+$/, 'city is a slug, such as "luxor"')
    .optional()
    .describe('A city slug. Omit for every city. An unknown slug is refused rather than ignored.')
    .meta({ example: 'luxor' }),
});

export type PlaceListQueryDto = z.infer<typeof placeListQuerySchema>;
