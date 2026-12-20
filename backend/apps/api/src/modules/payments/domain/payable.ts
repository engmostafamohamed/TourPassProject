import type { PaymentKind } from '../../../generated/prisma/enums.js';

/**
 * What a traveller may pay on a booking right now, and how much.
 *
 * `UC-B05`: *"when I choose the deposit (programme default 20 per cent) or the full amount."*
 * The choice is a visitor's, the arithmetic is not — the amounts come from what the booking was
 * agreed at and what has already been paid, never from the browser (`D7`).
 */

/** What is already known about the booking. Every figure its own, snapshotted at booking time. */
export interface BookingBalance {
  totalMinor: number;
  paidMinor: number;
  /** Per cent of the total that confirms the seats. The programme's, stored on the booking. */
  depositPct: number;
}

export type PayableChoice = 'deposit' | 'full';

export type PayableProblem = 'nothing_left_to_pay' | 'deposit_already_paid';

/**
 * The deposit, rounded to a whole minor unit.
 *
 * Rounded rather than floored: 20 % of 18,999 is 3,799.8, and a company that floors every
 * deposit gives away a fraction of a cent on every booking and a reconciliation mismatch on
 * every report. `amountsDue` in `modules/pricing` rounds the same way, and the two must agree
 * or the quote a traveller read is not the amount they are charged.
 */
export function depositOf(balance: BookingBalance): number {
  return Math.round((balance.totalMinor * balance.depositPct) / 100);
}

/** Everything still owed. */
export function outstandingOf(balance: BookingBalance): number {
  return Math.max(balance.totalMinor - balance.paidMinor, 0);
}

/**
 * How much this choice comes to, or why it cannot be made.
 *
 * **The deposit is only offered once.** A second one is not a smaller payment, it is a
 * misunderstanding: whatever is left after a deposit is the balance, and asking for 20 % again
 * would leave a booking permanently short. A traveller who has paid the deposit and comes back
 * pays the rest, which is what `full` means from then on.
 */
export function amountFor(
  balance: BookingBalance,
  choice: PayableChoice,
): { amountMinor: number; kind: PaymentKind } | { problem: PayableProblem } {
  const outstanding = outstandingOf(balance);
  if (outstanding === 0) return { problem: 'nothing_left_to_pay' };

  if (choice === 'full') {
    // `balance` once something has been paid, `full` when nothing has: the two are the same
    // amount here and a different line on an accountant's report.
    return { amountMinor: outstanding, kind: balance.paidMinor > 0 ? 'balance' : 'full' };
  }

  if (balance.paidMinor > 0) return { problem: 'deposit_already_paid' };

  const deposit = depositOf(balance);

  // A deposit that covers everything is the whole price, and calling it a deposit would leave a
  // booking that is paid in full but reads as awaiting its balance for ever.
  return deposit >= balance.totalMinor
    ? { amountMinor: balance.totalMinor, kind: 'full' }
    : { amountMinor: deposit, kind: 'deposit' };
}
