import { Inject, Injectable, Logger } from '@nestjs/common';
import { cairoDay, DomainError } from '@tourpass/shared';

import { PrismaService } from '../../../../platform/database/prisma.service.js';
import type { PrismaTransaction } from '../../../../platform/database/index.js';
import {
  CancelBookingCommand,
  cancellationProblem,
  cancellationTermsOf,
  refundOnCancellation,
  type BookingStatus,
  type CancellationProblem,
  type RefundReason,
} from '../../../booking/index.js';
import { IssueCreditNoteCommand } from '../../../invoicing/index.js';
import { allocateRefund, type RefundSlice } from '../../domain/refund-allocation.js';
import { ApplyPaymentEventCommand } from './apply-payment-event.command.js';
import { PAYMENT_GATEWAY, type PaymentGateway } from '../ports.js';

/** One slice of the refund, with the `Payment` row that was created for it. */
interface PlannedRefund extends RefundSlice {
  bookingId: string;
  /** The refund's own row, which the provider answer settles. */
  refundPaymentId: string;
  /** Our reference for this refund, unique and ours, the way every payment reference is. */
  reference: string;
}

/** What the traveller is told once it is done. */
export interface CancelledTrip {
  ref: string;
  seatsReleased: number;
  /** What the policy gave back, and why — saved on the booking either way (criterion 3). */
  refundMinor: number;
  refundReason: RefundReason;
  /**
   * What is actually on its way back, which can be less than `refundMinor`.
   *
   * Only when a payment cannot be refunded through a provider — cash, or a transaction the
   * provider refused. The credit note is for the whole figure, so the difference is money still
   * owed and somebody has to return it another way.
   */
  refundSentMinor: number;
  /** The credit note, when one was issued. */
  creditNoteNumber: string | null;
}

/**
 * Cancels a trip, gives the seats back and sends the refund — `UC-B13` (`TP-52`, `D59`).
 *
 * **It lives in `payments` because it is the only module allowed to see both halves.**
 * `PaymentsModule` already imports `BookingModule` and `depcruise` refuses a cycle, so a
 * cancellation that must release seats *and* refund transactions can only be orchestrated from
 * this side. The same reason `TP-76` put `expire-holds` here.
 *
 * **The cancellation commits before any money moves** (`D59`). One transaction cancels the
 * booking, releases the seats, writes the refund decision, creates a `Payment` row per slice of
 * the refund and issues the credit note — then the provider is asked, outside it. Three reasons,
 * in the order they matter:
 *
 *   1. A provider call inside the transaction holds a row lock open across the network. The
 *      departure is locked by the seat release, so the whole date would wait on Paymob.
 *   2. The traveller asked to cancel. Failing that because a refund could not be sent would
 *      leave them on a trip they have cancelled, with their seats still taken.
 *   3. The refund rows exist either way, so nothing is lost: a refund that could not be sent is
 *      a `pending` row with a credit note beside it, which is exactly the pair staff look for.
 *
 * **One credit note per cancellation, not per refund.** `D57` gives a credit note its own `TPC`
 * series and `D56` allows many against one invoice; issuing one per settled transaction would
 * number two documents for one correction. It is issued for the whole figure the policy decided,
 * inside the transaction, because a numbered document must commit with what it corrects.
 */
@Injectable()
export class CancelTripCommand {
  private readonly logger = new Logger('payments');

  constructor(
    private readonly prisma: PrismaService,
    private readonly cancelBooking: CancelBookingCommand,
    private readonly creditNotes: IssueCreditNoteCommand,
    private readonly applyEvent: ApplyPaymentEventCommand,
    @Inject(PAYMENT_GATEWAY) private readonly gateway: PaymentGateway,
  ) {}

  async run(customerId: string, ref: string, now: Date = new Date()): Promise<CancelledTrip> {
    const planned = await this.prisma.$transaction((tx) => this.cancelAndPlan(tx, customerId, ref, now));

    // Outside the transaction, and deliberately so. Each slice is sent and settled on its own:
    // one provider refusal must not undo the refunds that did go through, which is why this is a
    // loop over independent calls rather than one more transaction.
    let refundSentMinor = 0;
    for (const slice of planned.slices) {
      if (await this.sendRefund(slice, planned.currency)) refundSentMinor += slice.amountMinor;
    }

    return {
      ref: planned.ref,
      seatsReleased: planned.seatsReleased,
      refundMinor: planned.refundMinor,
      refundReason: planned.refundReason,
      refundSentMinor,
      creditNoteNumber: planned.creditNoteNumber,
    };
  }

  /**
   * The whole of the committed part: cancel, release, decide, record.
   *
   * Everything a traveller is promised happens here. What follows it only moves money that this
   * transaction has already said is owed.
   */
  private async cancelAndPlan(tx: PrismaTransaction, customerId: string, ref: string, now: Date) {
    // The customer is part of the lookup, not a check after it (`D55`). Another customer's
    // reference has nothing to return, and the refusal below is `404`, never `403`.
    const booking = await tx.booking.findFirst({
      where: { ref, customerId },
      select: {
        id: true,
        status: true,
        startDate: true,
        currency: true,
        totalMinor: true,
        paidMinor: true,
        customerId: true,
        policySnapshot: true,
      },
    });

    if (!booking) throw new DomainError('NOT_FOUND', 'No trip with that reference.', { ref });

    const cancellable = {
      status: booking.status as BookingStatus,
      startDate: booking.startDate.toISOString().slice(0, 10),
      totalMinor: booking.totalMinor,
      paidMinor: booking.paidMinor,
    };

    // Decided again here, on the row as it is now, and not taken from whatever the preview said.
    // A figure shown at 11:59 against a window that closes at noon must not be the figure paid.
    const problem = cancellationProblem(cancellable, cairoDay(now));
    if (problem !== null) {
      throw new DomainError('BOOKING_STATE_INVALID', messageFor(problem), { ref, problem });
    }

    const refund = refundOnCancellation(cancellable, cancellationTermsOf(booking.policySnapshot), now);

    const cancelled = await this.cancelBooking.run(tx, {
      bookingId: booking.id,
      reason: 'traveller',
      refund: { refundMinor: refund.refundMinor, reason: refund.reason },
    });

    const paid = await tx.payment.findMany({
      where: { bookingId: booking.id, status: 'succeeded' },
      select: { id: true, providerRef: true, amountMinor: true, createdAt: true },
    });

    // What has already gone back against each one. Summed from the refund rows that name it, so
    // a booking cancelled twice — or refunded by staff first — cannot send the same money twice.
    const refundable = [];
    for (const payment of paid) {
      refundable.push({ ...payment, refundedMinor: await refundedAgainst(tx, payment.id) });
    }

    const plan = allocateRefund(refundable, refund.refundMinor);

    if (plan.unallocatedMinor > 0) {
      // Not an error: the money is owed, the credit note says so, and a traveller who paid cash
      // is refunded by hand. Logged because nobody is watching a row.
      this.logger.warn(
        `Cancelling ${ref} owes ${plan.unallocatedMinor} that no provider payment can give back.`,
      );
    }

    // One row per slice, created now so that a provider call that never answers leaves a record
    // of what was meant to happen. `idempotencyKey` is ours and unique, the same shape
    // `CreatePaymentIntentCommand` uses, so a callback could still find the row.
    const slices: PlannedRefund[] = [];
    for (const [index, slice] of plan.slices.entries()) {
      const reference = `${ref}-R${index + 1}-${Date.now().toString(36)}`;
      const row = await tx.payment.create({
        data: {
          bookingId: booking.id,
          customerId: booking.customerId,
          kind: 'refund',
          method: 'card',
          status: 'pending',
          amountMinor: slice.amountMinor,
          currency: booking.currency,
          provider: this.gateway.name,
          idempotencyKey: reference,
          refundForId: slice.paymentId,
        },
        select: { id: true },
      });

      slices.push({ ...slice, bookingId: booking.id, refundPaymentId: row.id, reference });
    }

    const creditNoteNumber = await this.issueCreditNote(tx, booking.id, refund.refundMinor);

    return {
      ref: cancelled.reference,
      seatsReleased: cancelled.seatsReleased,
      refundMinor: refund.refundMinor,
      refundReason: refund.reason,
      currency: booking.currency,
      creditNoteNumber,
      slices,
    };
  }

  /**
   * Credits the booking's invoice, when there is one to credit.
   *
   * A booking cancelled before its deposit was ever paid has no invoice — nothing was sold — so
   * there is nothing to correct and no note is issued. That is the ordinary case for a `held`
   * booking and is not a failure.
   */
  private async issueCreditNote(
    tx: PrismaTransaction,
    bookingId: string,
    refundMinor: number,
  ): Promise<string | null> {
    if (refundMinor <= 0) return null;

    const invoice = await tx.invoice.findFirst({
      where: { bookingId, kind: 'invoice' },
      select: { id: true },
    });

    if (!invoice) return null;

    const note = await this.creditNotes.run(tx, invoice.id, refundMinor);

    return note.number;
  }

  /**
   * Sends one refund and records whatever came back.
   *
   * **Never throws.** The booking is already cancelled and committed; a provider that refuses or
   * does not answer leaves a `pending` refund row and a logged error, which is a thing staff can
   * act on — and it does not take the next slice down with it.
   */
  private async sendRefund(slice: PlannedRefund, currency: string): Promise<boolean> {
    try {
      const record = await this.gateway.refund({
        reference: slice.reference,
        providerRef: slice.providerRef,
        amount: { amountMinor: slice.amountMinor, currency },
      });

      const applied = await this.applyEvent.run(
        {
          id: slice.refundPaymentId,
          status: 'pending',
          amountMinor: slice.amountMinor,
          // The currency the refund was asked for in, which is the booking's own (`TP-80`).
          currency,
          bookingId: slice.bookingId,
          kind: 'refund',
          refundForId: slice.paymentId,
        },
        record.event,
        // **Honestly false.** We asked and read the answer, so there was never a signature to
        // check — the same reading `ReconcilePaymentCommand` makes of an inquiry (`TP-76`).
        { payload: record.raw as object, signatureValid: false },
      );

      return applied.handled && record.event.outcome === 'succeeded';
    } catch (error) {
      this.logger.error(
        `Refund ${slice.reference} of ${slice.amountMinor} could not be sent. ` +
          'The booking is cancelled and the money is still owed.',
        error instanceof Error ? error.stack : undefined,
        'payments',
      );

      return false;
    }
  }
}

/** What has already been refunded against one payment, in minor units. */
async function refundedAgainst(tx: PrismaTransaction, paymentId: string): Promise<number> {
  const sent = await tx.payment.aggregate({
    where: { refundForId: paymentId, status: { in: ['pending', 'succeeded'] } },
    _sum: { amountMinor: true },
  });

  return sent._sum.amountMinor ?? 0;
}

function messageFor(problem: CancellationProblem): string {
  if (problem === 'already_cancelled') return 'That trip is already cancelled.';
  if (problem === 'trip_started') return 'That trip has already started, so it cannot be cancelled here.';

  return 'That trip cannot be cancelled.';
}
