import { z } from 'zod';

/**
 * What `/programmes/:slug/reviews` accepts in its query string.
 *
 * A page and an offset, and nothing else: which reviews a visitor may read is not theirs to
 * choose, so there is no `includeHidden` to be talked into.
 */
export const reviewListQuerySchema = z.object({
  limit: z.coerce
    .number()
    .int()
    .min(1)
    .max(50)
    .optional()
    .describe('How many to return. Ten if omitted, and fifty however much more is asked for.')
    .meta({ example: 10 }),
  offset: z.coerce
    .number()
    .int()
    .min(0)
    .max(10_000)
    .optional()
    .describe('How many to skip. `total` says how many there are.')
    .meta({ example: 0 }),
});

export type ReviewListQueryDto = z.infer<typeof reviewListQuerySchema>;
