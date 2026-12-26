import { z } from 'zod';

import type { StartedPayment } from '../../../../modules/payments/index.js';

/**
 * Where to go to pay the balance, and what is about to be charged.
 *
 * **Smaller than the website's `StartedPayment` on purpose, not by accident.** That one also
 * publishes `kind` and `reference`: `kind`, because a visitor at the end of booking chose between
 * a deposit and the full price and the answer says which they got, and `reference`, because the
 * website's return page polls with it. Here the kind is always `balance` — it is the only thing
 * this route does — and the page that comes back is the trip itself, which is found by the
 * booking reference the customer already has. Publishing our internal attempt id to a page that
 * has no use for it would be a field to keep answering for ever.
 */
export const balancePaymentSchema = z
  .object({
    checkoutUrl: z
      .url()
      .describe("The provider's own page. Send the customer there; do not try to render it.")
      .meta({ example: 'https://accept.paymob.com/unifiedcheckout/?publicKey=pk_live_x&clientSecret=csk_x' }),
    amountMinor: z
      .int()
      .describe('The whole balance, read from the booking and never from the request (`D7`).')
      .meta({ example: 120_000 }),
    currency: z.string().meta({ example: 'USD' }),
  })
  .meta({ id: 'BalancePayment' });

export type BalancePaymentDto = z.infer<typeof balancePaymentSchema>;

/**
 * The command answers with more than this route publishes, so the narrowing is checked by the
 * compiler rather than trusted: a field renamed in `StartedPayment` fails here.
 */
export const BALANCE_PAYMENT_FROM: (p: StartedPayment) => BalancePaymentDto = (p) => ({
  checkoutUrl: p.checkoutUrl,
  amountMinor: p.amountMinor,
  currency: p.currency,
});
