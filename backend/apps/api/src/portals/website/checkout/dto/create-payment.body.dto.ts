import { z } from 'zod';

/**
 * What `POST /bookings/:ref/payments` accepts.
 *
 * **One field, and it is not an amount.** The visitor chooses *deposit* or *full*; what that
 * comes to is read from the booking's own snapshot (`D7`). A body carrying a figure would be a
 * checkout anybody could name their own price at.
 */
export const createPaymentBodySchema = z.object({
  choice: z
    .enum(['deposit', 'full'])
    .describe(
      'What to pay now. `deposit` is the percentage the programme asked for when the booking ' +
        'was made — not what it asks today — and is offered only once; after that the rest is ' +
        'the balance and `full` means it.',
    )
    .meta({ example: 'deposit' }),
});

export type CreatePaymentBodyDto = z.infer<typeof createPaymentBodySchema>;
