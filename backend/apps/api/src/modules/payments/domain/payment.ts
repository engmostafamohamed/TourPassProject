/**
 * A payment's status, and the only moves between them (D31 §2, `TP-370`).
 *
 * A payment is one attempt to move money, not the booking's running total: the booking carries
 * `paidMinor` and `paymentStatus`, and every attempt against it — successful, failed, expired or
 * refunded — is a row here. That split is why a failed card does not make a booking "failed"
 * (`src/seed/mapping.mts` says the same), and why a retry is a new row rather than a reset of
 * this one: `providerRef` is unique, so one row can only ever describe one attempt.
 *
 * **The status list is the schema's, not D31's.** D31 named `initiated`, which has never existed,
 * and omitted `expired`, which `payments.prisma` has carried since `TP-88` for a kiosk code that
 * stops being payable. The decision register is corrected rather than the schema.
 */
import { DomainError } from '@tourpass/shared';

/**
 * Declared here rather than imported from the generated Prisma client, following the other
 * domain files. `payment.spec.ts` asserts this list equals the database enum.
 */
export type PaymentStatus = 'pending' | 'succeeded' | 'failed' | 'refunded' | 'expired';

/** Where a payment may go next. An empty list is a status nothing leaves. */
export const PAYMENT_TRANSITIONS: Readonly<Record<PaymentStatus, readonly PaymentStatus[]>> = {
  // Asked for and not yet answered. All three answers come from outside: the provider says it
  // worked or it did not, and `expired` is a kiosk code nobody paid before its time ran out.
  pending: ['succeeded', 'failed', 'expired'],

  // Money arrived. The only thing that can happen to it afterwards is going back.
  //
  // A refund is also its own `Payment` of kind `refund`, with a credit note beside it; marking
  // the original `refunded` is what stops it being refunded a second time (UC-S15). Two partial
  // refunds are therefore two refund rows against one original marked once — the marker says
  // "money has gone back against this", not "all of it has".
  succeeded: ['refunded'],

  // All final. A provider that reports success after reporting failure is contradicting itself,
  // and that is worth a 409 and a look rather than a silent correction — the amount a person was
  // told they were not charged is not a number to quietly change.
  failed: [],
  expired: [],
  refunded: [],
};

/** Every status. Useful to a test and to a reader. */
export const PAYMENT_STATUSES = Object.keys(PAYMENT_TRANSITIONS) as readonly PaymentStatus[];

/** True when nothing leaves this status. */
export const isFinalPaymentStatus = (status: PaymentStatus): boolean =>
  PAYMENT_TRANSITIONS[status].length === 0;

/** True when the move is allowed. Staying put is not a move, and is not allowed. */
export const canMovePayment = (from: PaymentStatus, to: PaymentStatus): boolean =>
  PAYMENT_TRANSITIONS[from].includes(to);

/**
 * The one function that moves a payment.
 *
 * `from === to` is refused, which matters more here than on a booking: a payment provider resends
 * events, and a resent "succeeded" arriving at an already-succeeded payment must be **ignored**
 * by the handler that recognises it as a repeat (`providerEventId` is unique, `TP-101`) — not
 * waved through here as a harmless no-op. Those are different outcomes: one credits the booking
 * once, the other credits it twice.
 */
export function assertPaymentMove(from: PaymentStatus, to: PaymentStatus): void {
  if (canMovePayment(from, to)) return;

  throw new DomainError('PAYMENT_STATE_INVALID', `A payment cannot go from ${from} to ${to}.`, {
    from,
    to,
    allowed: PAYMENT_TRANSITIONS[from],
  });
}
