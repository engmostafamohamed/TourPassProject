import { z } from 'zod';

// `REFUND_REASONS` from booking, which owns the rule; the shape from payments, which
// orchestrates the cancellation.
import { REFUND_REASONS } from '../../../../modules/booking/index.js';
import type { CancelledTrip } from '../../../../modules/payments/index.js';

/**
 * What a cancellation did — `UC-B13`, criteria 2 and 3.
 *
 * **There is no request body**, for the same reason the balance route has none (`D58`): there is
 * nothing to choose. What comes back is decided by the policy the booking agreed to, and a
 * request that named an amount would be a refund anybody could set the size of.
 */
export const cancelledTripSchema = z
  .object({
    ref: z.string().meta({ example: 'TP-EG11-3201' }),
    seatsReleased: z
      .int()
      .describe('The seats given back to the departure, which is every seat the party held.')
      .meta({ example: 2 }),
    refundMinor: z
      .int()
      .describe('What the policy gave back. **0 is a real answer**, with the reason beside it.')
      .meta({ example: 27_600 }),
    refundReason: z
      .enum(REFUND_REASONS)
      .describe('Why it came to that. The same list the preview answers with.')
      .meta({ example: 'free_window' }),
    refundSentMinor: z
      .int()
      .describe(
        'What is actually on its way back through the provider. Less than `refundMinor` only ' +
          'when a payment cannot be refunded automatically — cash, or a transaction the provider ' +
          'refused — in which case the credit note stands and staff return the difference.',
      )
      .meta({ example: 27_600 }),
    creditNoteNumber: z
      .string()
      .nullable()
      .describe(
        "The credit note issued against the booking's invoice, in its own `TPC` series (`D57`). " +
          'Null when nothing was refunded, or when the booking never had an invoice because ' +
          'nothing was ever paid for it.',
      )
      .meta({ example: 'TPC-2026-0007' }),
  })
  .meta({ id: 'CancelledTrip' });

export type CancelledTripDto = z.infer<typeof cancelledTripSchema>;

/** Checked by the compiler rather than trusted: a field renamed in the command fails here. */
export const CANCELLED_TRIP_FROM: (t: CancelledTrip) => CancelledTripDto = (t) => ({
  ref: t.ref,
  seatsReleased: t.seatsReleased,
  refundMinor: t.refundMinor,
  refundReason: t.refundReason,
  refundSentMinor: t.refundSentMinor,
  creditNoteNumber: t.creditNoteNumber,
});
