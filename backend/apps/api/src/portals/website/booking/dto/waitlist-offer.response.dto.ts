import { z } from 'zod';

import { translated } from '../../../../platform/http/index.js';

/**
 * What `GET /waitlist/offers/:token` answers.
 *
 * Enough for the booking flow to open on the right date with the right party, and nothing else.
 * In particular **no email address and no name**: the token comes out of a link that can be
 * forwarded, pasted into a chat or read over somebody's shoulder, and a page that echoed who the
 * offer belongs to would turn a mislaid link into a disclosure. The party holding it already
 * knows who they are.
 */
export const waitlistOfferResponseSchema = z
  .object({
    programmeSlug: z
      .string()
      .describe('The programme to book, so the flow can open on it.')
      .meta({ example: 'luxaswan5' }),
    programmeTitle: translated.describe('Its name, to show on the page.'),
    date: z.string().describe('The departure day the seats are held on.').meta({ example: '2027-03-06' }),
    seats: z
      .int()
      .describe('How many seats are held, which is the party that joined the list.')
      .meta({ example: 4 }),
    expiresAt: z.iso
      .datetime()
      .describe('When the hold lapses and the seats pass to the next party waiting.')
      .meta({ example: '2027-01-02T09:00:00.000Z' }),
  })
  .meta({
    id: 'WaitlistOffer',
    example: {
      programmeSlug: 'luxaswan5',
      programmeTitle: {
        en: 'Luxor and Aswan, airport to airport',
        ar: 'الأقصر وأسوان، من المطار إلى المطار',
      },
      date: '2027-03-06',
      seats: 4,
      expiresAt: '2027-01-02T09:00:00.000Z',
    },
  });

export type WaitlistOfferResponseDto = z.infer<typeof waitlistOfferResponseSchema>;
