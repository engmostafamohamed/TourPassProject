import { Injectable } from '@nestjs/common';

import { PrismaService } from '../../../../platform/database/prisma.service.js';

/** A booking with a payment nobody has had an answer about. */
export interface StalePayment {
  bookingId: string;
  /** The booking's own reference, so a log line names something a person can look up. */
  ref: string;
  /** The oldest unanswered payment on it, for the log line and for ordering. */
  since: Date;
}

/**
 * The payments the provider never answered for — criterion 1 of `UC-J05` (`TP-80`).
 *
 * **This is not the question `expire-holds` asks**, which is why it is its own query. That job
 * only ever looks at a booking whose *hold* is lapsing, so a payment on a booking that was
 * confirmed another way, or whose hold was cleared, or that was never held at all, is never
 * asked about by anything. The criterion says *"yesterday's payments"*: every row still
 * `pending` from a day that is over, whatever the booking around it is doing.
 *
 * **`@@index([status, createdAt])` is exactly this query**, and it has been on `payments` since
 * `TP-88` with nothing reading it.
 *
 * ## What it deliberately does not find
 *
 * The reverse direction — a transaction at the provider with **no row of ours at all**. That
 * needs a *list the transactions in a date range* operation, and `PaymentGateway` has none:
 * `findPayment` asks about one of our references, so it can only ever find something we already
 * know about. Paymob's published collections, which `PaymobGateway` is written from, carry no
 * such endpoint either (`TP-100`, `D47`), and inventing one would be worse than leaving it out
 * because it would look finished. Said on the issue rather than counted as met.
 */
@Injectable()
export class StalePaymentsQuery {
  constructor(private readonly prisma: PrismaService) {}

  /**
   * @param before Payments started before this instant. The job passes the start of today in
   *   Cairo, so "yesterday's" means a day that has actually ended in Egypt.
   * @param limit At most this many bookings in one run, oldest first. A cap rather than
   *   everything: one run that tries to reach the provider ten thousand times is a run that
   *   times out and reconciles nothing, and the oldest are the ones most worth asking about.
   */
  async run(before: Date, limit = 200): Promise<StalePayment[]> {
    const rows = await this.prisma.payment.findMany({
      where: {
        status: 'pending',
        createdAt: { lt: before },
        // **Never a refund.** `findPayment` asks Paymob by `merchant_order_id`, which a refund
        // has none of — it is a transaction against an order, not an order — so asking about one
        // would either answer nothing or answer about the payment being given back (`TP-52`).
        kind: { not: 'refund' },
        // No reference, nothing to ask about. A row without one never reached the provider.
        idempotencyKey: { not: null },
      },
      orderBy: { createdAt: 'asc' },
      select: { bookingId: true, createdAt: true, booking: { select: { ref: true } } },
    });

    // One entry per booking, not per payment: `ReconcilePaymentCommand` already walks every
    // pending payment on the booking it is given, so a booking with three unanswered attempts
    // would otherwise be asked about three times over.
    const byBooking = new Map<string, StalePayment>();

    for (const row of rows) {
      if (byBooking.has(row.bookingId)) continue;

      byBooking.set(row.bookingId, {
        bookingId: row.bookingId,
        ref: row.booking.ref,
        since: row.createdAt,
      });

      if (byBooking.size >= limit) break;
    }

    return [...byBooking.values()];
  }
}
