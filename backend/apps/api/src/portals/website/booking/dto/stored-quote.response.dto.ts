import { z } from 'zod';

import { quoteResponseSchema } from '../../programmes/dto/quote.response.dto.js';

/**
 * What `POST /quotes` answers with: the price, and the id and expiry that make it a promise.
 *
 * The price itself is `Quote`, the same model `GET /programmes/:slug/quote` returns, reused rather
 * than restated — two schemas for one answer is how a page and a booking come to disagree about
 * what a field means.
 */
export const storedQuoteResponseSchema = z
  .object({
    quoteId: z
      .uuid()
      .describe('Send this as `quoteId` on `POST /bookings`. It is what the price is checked against.')
      .meta({ example: '0193f3b2-6c4a-7f10-9d2e-5a1b2c3d4e5f' }),
    expiresAt: z.iso
      .datetime()
      .describe(
        'When this price stops standing, 30 minutes from now. Past it a booking is refused with ' +
          '`QUOTE_EXPIRED` and a fresh quote, rather than charged a figure that may have moved.',
      ),
    quote: quoteResponseSchema,
  })
  .meta({ id: 'StoredQuote' });

export type StoredQuoteResponseDto = z.infer<typeof storedQuoteResponseSchema>;
