import { z } from 'zod';

import type { CreatedBooking } from '../../../../modules/booking/index.js';

/**
 * What `POST /bookings` answers with.
 *
 * Deliberately small: the reference to quote down the phone, what is owed, and when the seats go
 * back. Not the whole booking — nothing at this point needs it, and the confirmation page reads
 * what it shows from the reference.
 */
export const bookingResponseSchema = z
  .object({
    ref: z
      .string()
      .describe('The human reference, on the invoice and in every email about this trip.')
      .meta({ example: 'TP-EG11-3201' }),
    status: z
      .string()
      .describe(
        '`held` — the seats are reserved and nothing is paid. A booking becomes `confirmed` ' +
          'only through a payment event (`D31 §2`), which is `TP-45` and `TP-101`.',
      )
      .meta({ example: 'held' }),
    totalMinor: z.int().describe('Everything, extras included.').meta({ example: 189_500 }),
    depositMinor: z.int().describe('What confirms the seats.').meta({ example: 37_900 }),
    currency: z.string().meta({ example: 'USD' }),
    heldUntil: z.iso
      .datetime()
      .nullable()
      .describe('When the seats go back if nobody pays. From the schedule, 24 hours in the seed.'),
  })
  .meta({ id: 'CreatedBooking' });

export type BookingResponseDto = z.infer<typeof bookingResponseSchema>;
export const BOOKING_RESPONSE_MATCHES_THE_COMMAND: (b: CreatedBooking) => BookingResponseDto = (b) => b;
