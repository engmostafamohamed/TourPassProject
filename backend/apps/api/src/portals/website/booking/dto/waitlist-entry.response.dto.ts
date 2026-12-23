import { z } from 'zod';

/**
 * What `POST /waitlist` answers.
 *
 * Deliberately thin. It says nothing about how long the queue is or where in it they are: a
 * position is a promise, and the one this product can keep is "the oldest entries that fit are
 * offered first" (`UC-J03`), which is not the same as third in line — a party of four ahead of
 * you is skipped the day two seats free up. Telling somebody they are third and then offering
 * the seat to somebody behind them is worse than telling them nothing.
 */
export const waitlistEntryResponseSchema = z
  .object({
    entryId: z.uuid().describe('The entry, so the team can be pointed at it.'),
    date: z.string().describe('The departure day being waited for.').meta({ example: '2027-03-06' }),
    travellers: z.int().describe('How many the entry is for, as it now stands.').meta({ example: 4 }),
    alreadyWaiting: z
      .boolean()
      .describe(
        'True when this address was already on that date, in which case nothing was written ' +
          'and `travellers` is what the first entry said.',
      ),
  })
  .meta({
    id: 'WaitlistEntry',
    example: {
      entryId: '0194f0a2-6f3a-7c1b-9a2e-6b1d3f5a7c91',
      date: '2027-03-06',
      travellers: 4,
      alreadyWaiting: false,
    },
  });

export type WaitlistEntryResponseDto = z.infer<typeof waitlistEntryResponseSchema>;
