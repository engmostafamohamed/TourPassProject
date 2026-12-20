import { z } from 'zod';

import type { BookingPaymentStatus, StartedPayment } from '../../../../modules/payments/index.js';

/** Where to send the visitor, and what they are about to be charged. */
export const startedPaymentSchema = z
  .object({
    checkoutUrl: z
      .url()
      .describe("The provider's own page. Send the visitor there; do not try to render it.")
      .meta({ example: 'https://accept.paymob.com/unifiedcheckout/?publicKey=pk_live_x&clientSecret=csk_x' }),
    amountMinor: z.int().describe('What this attempt charges.').meta({ example: 37_900 }),
    currency: z.string().meta({ example: 'USD' }),
    kind: z
      .enum(['deposit', 'balance', 'full'])
      .describe(
        '`balance` rather than `full` once a deposit has been paid: the same money, a different line.',
      ),
    reference: z
      .string()
      .describe('This attempt, as the provider will quote it back on its callback.')
      .meta({ example: 'TP-EG11-3201-m4x9k2' }),
  })
  .meta({ id: 'StartedPayment' });

/**
 * What a booking's payment looks like after the visitor comes back.
 *
 * **The browser's redirect is not evidence.** Paymob's own documentation says *"Don't use the
 * transaction response callback to update your order status"* — anybody can call that URL with
 * anything. This reports what the **webhook** has made true, which is why a return page polls
 * it rather than believing the query string it was sent with.
 */
export const paymentStatusSchema = z
  .object({
    ref: z.string().meta({ example: 'TP-EG11-3201' }),
    status: z
      .string()
      .describe('The booking: `held`, `pending_payment`, `confirmed`, `completed`, `cancelled`.')
      .meta({ example: 'confirmed' }),
    paymentStatus: z.string().meta({ example: 'deposit_paid' }),
    totalMinor: z.int(),
    paidMinor: z.int(),
    outstandingMinor: z.int().describe('What is still owed. Zero on a booking paid in full.'),
    currency: z.string().meta({ example: 'USD' }),
    lastAttempt: z
      .string()
      .nullable()
      .describe('The newest payment attempt, or null when nothing has been tried yet.'),
  })
  .meta({ id: 'BookingPaymentStatus' });

export const STARTED_PAYMENT_MATCHES: (p: StartedPayment) => z.infer<typeof startedPaymentSchema> = (p) =>
  p as z.infer<typeof startedPaymentSchema>;
export const PAYMENT_STATUS_MATCHES: (s: BookingPaymentStatus) => z.infer<typeof paymentStatusSchema> = (s) =>
  s;
