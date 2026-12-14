import { z } from 'zod';

/**
 * What `/programmes/:slug/departures` accepts in its query string.
 *
 * An object with one key rather than a bare number, so the contract is derived from the schema
 * instead of written beside it. The bare schema it replaces was published as a **required**
 * parameter, which it never was — a reader of the contract was told to send a `limit` the
 * endpoint is happy without.
 */
export const departureListQuerySchema = z.object({
  limit: z.coerce
    .number()
    .int()
    .min(1)
    .max(60)
    .optional()
    .describe('How many dates to return. Twelve if omitted, and sixty however much more is asked for.')
    .meta({ example: 12 }),
});

export type DepartureListQueryDto = z.infer<typeof departureListQuerySchema>;
