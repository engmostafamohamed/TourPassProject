import { z } from 'zod';

/**
 * A programme slug in the path.
 *
 * Checked before it reaches the database: the slug goes into a query, and a path parameter is
 * the most reachable untrusted input an API has. Prisma parameterises it, so this is not what
 * stops an injection — it stops a 200-character path turning into a database round trip, and
 * it gives a clear 422 instead of an empty 404.
 */
export const programmeSlugSchema = z
  .string()
  .min(1)
  .max(80)
  .regex(/^[a-z0-9-]+$/, 'A programme slug is lower-case letters, digits and hyphens.')
  .describe(
    "The programme's slug: lower-case letters, digits and hyphens. Anything else is a 422, not a 404.",
  )
  .meta({ example: 'cairo4' });
