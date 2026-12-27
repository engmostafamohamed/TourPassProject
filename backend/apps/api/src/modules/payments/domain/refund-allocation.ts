/**
 * Which payments a refund comes out of, and how much of each (`UC-B13`, `TP-52`, `D59`).
 *
 * A booking's money arrives in pieces — a deposit, then the balance — and Paymob refunds **one
 * transaction**, not an order, so "give $1,104 back" has to become one or more refunds against
 * named transactions before anything can be sent. That translation is this file.
 *
 * **Newest payment first** (`D59`). The alternative, oldest first, would send a cancellation's
 * refund against the deposit — often months old, and the transaction most likely to be past the
 * provider's own refund window — while the balance, taken days ago, sat untouched. Newest first
 * keeps as much of the refund as possible inside the window and leaves the oldest transaction
 * alone until there is no other way to pay.
 *
 * It decides **nothing about how much** is owed: `refundOnCancellation` does that, from the terms
 * the booking agreed to. This only divides a figure it is handed.
 */

/** One succeeded payment, as little of it as the division needs. */
export interface RefundablePayment {
  id: string;
  /**
   * The provider's own transaction id, which is what a refund names.
   *
   * Null for a payment that never reached a provider — cash, a transfer, anything recorded by
   * hand. There is nothing to send such a payment back through, so it is left out of the plan
   * and counted as unallocated rather than silently skipped.
   */
  providerRef: string | null;
  amountMinor: number;
  /** What has already gone back against this payment, so two cancellations cannot double-spend it. */
  refundedMinor: number;
  createdAt: Date;
}

/** One refund to send: against this transaction, for this much. */
export interface RefundSlice {
  paymentId: string;
  providerRef: string;
  amountMinor: number;
}

export interface RefundPlan {
  slices: RefundSlice[];
  /**
   * What the plan could not place: more was owed than the payments can give back, or the only
   * payment left has no provider reference.
   *
   * It is never hidden. A refund that cannot be sent is still owed, and the credit note says so;
   * somebody has to return it another way.
   */
  unallocatedMinor: number;
}

/**
 * Divides one refund across the payments that paid for the booking, newest first.
 *
 * Takes them in any order and sorts by `createdAt` itself: the caller's query orders them too,
 * and a rule that quietly depended on that would break the first time somebody added a `select`
 * without an `orderBy`.
 */
export function allocateRefund(payments: readonly RefundablePayment[], refundMinor: number): RefundPlan {
  if (refundMinor <= 0) return { slices: [], unallocatedMinor: 0 };

  const newestFirst = [...payments].sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());

  const slices: RefundSlice[] = [];
  let left = refundMinor;

  for (const payment of newestFirst) {
    if (left <= 0) break;

    const available = payment.amountMinor - payment.refundedMinor;
    if (available <= 0) continue;

    // No transaction to name, so nothing can be sent against it. Counted as unallocated by
    // falling through — never skipped as though this payment had given its share back.
    if (payment.providerRef === null || payment.providerRef === '') continue;

    const amountMinor = Math.min(available, left);
    slices.push({ paymentId: payment.id, providerRef: payment.providerRef, amountMinor });
    left -= amountMinor;
  }

  return { slices, unallocatedMinor: left };
}

/** What a plan actually sends, which is the figure a customer should be told. */
export const plannedRefundMinor = (plan: RefundPlan): number =>
  plan.slices.reduce((total, slice) => total + slice.amountMinor, 0);
