import { Injectable, Logger } from '@nestjs/common';

import { PrismaService } from '../../../../platform/database/prisma.service.js';
import type { PrismaTransaction } from '../../../../platform/database/index.js';
import { assertBookingMove, SendPaymentEmailCommand, type BookingStatus } from '../../../booking/index.js';
import { IssueInvoiceCommand } from '../../../invoicing/index.js';
import { assertPaymentMove } from '../../domain/payment.js';
import type { GatewayEvent } from '../ports.js';

/** The payment this event is about, as little of it as the decision needs. */
export interface PaymentRow {
  id: string;
  status: string;
  amountMinor: number;
  bookingId: string;
  /**
   * What kind of movement this is, and the one thing that decides which way the money goes.
   *
   * Added by `TP-52`: a refund arrives here exactly like a payment — a provider answer about one
   * row — and without this the booking would be **credited** for money it had just given back.
   */
  kind: string;
  /**
   * The payment a refund gives back, so the original can be marked. Null on every other kind.
   *
   * Required rather than optional, although it is null for most rows: a caller that forgot to
   * select it would leave a real refund looking like a first payment, and the booking would be
   * credited for money it had just given back. Required, the compiler asks for it.
   */
  refundForId: string | null;
}

/** Where the news came from, and therefore how much of it can be vouched for. */
export interface EventSource {
  /** Exactly what the provider said, stored as the evidence for what was done about it. */
  payload: object;
  /**
   * True only for a callback whose signature verified.
   *
   * **False for an inquiry, and that is not a defect.** We opened the connection and asked, so
   * there was never a signature to check; writing `true` would claim a guarantee nobody made.
   */
  signatureValid: boolean;
}

/** What the caller is told. `handled: false` means this event had already been dealt with. */
export interface AppliedEvent {
  handled: boolean;
}

/**
 * Turns one provider event into rows: the event itself, then the payment, then the booking.
 *
 * Extracted from `HandleWebhookCommand` when `UC-J01` became its second caller (`TP-76`). There
 * are now two ways to learn that money moved — the provider tells us (`TP-101`) or we ask it
 * (`ReconcilePaymentCommand`) — and they must do **exactly** the same thing afterwards. Two
 * copies of "mark the payment, credit the booking, clear the hold" would be two places for the
 * deposit arithmetic to drift, and only one of them would be the one anybody tested.
 *
 * The order is the requirement, and it is `TP-101`'s:
 *
 *   1. **Every event is stored before it runs.** A crash halfway through then leaves a record
 *      that something arrived, rather than nothing at all.
 *   2. **A repeated event id is ignored.** `PaymentEvent.providerEventId` is unique and the
 *      insert is what detects the repeat — not a query beforehand, which two simultaneous
 *      deliveries would both pass.
 *
 * Because both callers put the **provider's own transaction id** in `providerEventId`, that one
 * unique index also settles the race between them: whichever of the inquiry and the callback
 * arrives second is recognised as the same event and changes nothing.
 */
@Injectable()
export class ApplyPaymentEventCommand {
  private readonly logger = new Logger('payments');

  constructor(
    private readonly prisma: PrismaService,
    private readonly email: SendPaymentEmailCommand,
    private readonly invoices: IssueInvoiceCommand,
  ) {}

  async run(payment: PaymentRow, event: GatewayEvent, source: EventSource): Promise<AppliedEvent> {
    return this.prisma.$transaction(async (tx) => {
      try {
        await tx.paymentEvent.create({
          data: {
            paymentId: payment.id,
            providerEventId: event.providerEventId,
            signatureValid: source.signatureValid,
            payload: source.payload,
          },
        });
      } catch (error) {
        if (!isDuplicateEvent(error)) throw error;

        // The same thing again — a resent callback, or a callback for what an inquiry already
        // settled. Nothing is touched, and the caller is told so it can answer the provider that
        // all is well: from the provider's side it is, because the first one was handled.
        this.logger.log(`Ignored a repeated payment event ${event.providerEventId}`);

        return { handled: false };
      }

      await this.applyTo(tx, payment, event);

      await tx.paymentEvent.update({
        where: { providerEventId: event.providerEventId },
        data: { processedAt: new Date() },
      });

      return { handled: true };
    });
  }

  /**
   * Moves the payment, and the booking with it.
   *
   * Both moves go through the state machines `TP-370` declared, so a provider reporting success
   * after it reported failure is refused by name (`PAYMENT_STATE_INVALID`) rather than quietly
   * overwriting a row.
   */
  private async applyTo(tx: PrismaTransaction, payment: PaymentRow, event: GatewayEvent): Promise<void> {
    const next = event.outcome === 'succeeded' ? 'succeeded' : 'failed';
    assertPaymentMove(payment.status as 'pending', next);

    await tx.payment.update({ where: { id: payment.id }, data: { status: next } });

    // **A refund is money going the other way, and nothing below applies to it** (`TP-52`). It
    // does not confirm a booking — the booking is already cancelled — it does not invoice one,
    // and the booking's `paidMinor` goes *down*. Branching here rather than threading a sign
    // through the arithmetic below: the two paths share only the event row and the status move,
    // and a single function that did both would be read wrongly by whoever edits it next.
    if (payment.kind === 'refund') {
      await this.refundApplied(tx, payment, next);
      return;
    }

    if (next === 'failed') {
      // `D31 §2`, read out of the data: all four bookings with a failed payment sit in
      // `pending_payment` with their hold already lapsed. A failed card does not un-ask for the
      // money, so the booking does not move back to `held`; a retry is a new `Payment` row.
      //
      // **No email.** A declined card is the card issuer's news, not ours, and the traveller is
      // looking at the result on screen; a message about it would arrive after they had already
      // tried again.
      return;
    }

    const booking = await tx.booking.findUniqueOrThrow({
      where: { id: payment.bookingId },
      select: { status: true, paidMinor: true, totalMinor: true },
    });

    const paidMinor = booking.paidMinor + payment.amountMinor;

    // **A balance payment arrives at a booking that is already confirmed**, and asking for a move
    // it does not need is refused: `assertBookingMove` rejects `from === to` on purpose, because
    // a command that re-confirms a confirmed booking has usually run twice. Its own comment says
    // what to do instead — *"where repeating really is harmless, the caller checks the status
    // first"* — and this is that caller.
    //
    // Found by `TP-53`: nothing had ever sent the second callback, so the deposit path was green
    // and the balance path answered **409**. The provider had taken the money, `paid_minor` was
    // never credited, and Paymob would have retried that callback for ever.
    const confirmedNow = booking.status !== 'confirmed';

    if (confirmedNow) {
      assertBookingMove(booking.status as BookingStatus, 'confirmed');
    }

    await tx.booking.update({
      where: { id: payment.bookingId },
      data: {
        status: 'confirmed',
        paidMinor,
        // A deposit is not the whole price. `paid` only when nothing is left.
        paymentStatus: paidMinor >= booking.totalMinor ? 'paid' : 'deposit_paid',
        // The seats are bought, so the hold is over. Leaving it set would let `UC-J01` release
        // the seats of a confirmed booking.
        heldUntil: null,
      },
    });

    // **The sale is invoiced once, when it becomes a sale** (`D31 §3`, `TP-371`). A booking is
    // invoiced for the whole trip, not for each payment — the prototype says so in
    // `invoice-kit.js`'s own header ("one per booking"), and `invoices_one_per_booking_idx` makes
    // it true — so the deposit issues the invoice and the balance issues nothing. The later
    // payment gets a receipt, which is the email below.
    //
    // Inside this transaction, and for a stronger reason than the email: an invoice is a numbered
    // legal document, and one issued for a booking that then rolled back would be a hole in a
    // sequence that may not have holes.
    const invoice = confirmedNow ? await this.invoices.run(tx, payment.bookingId) : null;

    // Last, and inside this transaction (`D36`, `TP-53`). The row either commits with the
    // confirmation or disappears with it, so a customer is never told about a booking that was
    // rolled back and never left untold about one that was not.
    await this.email.run(tx, {
      bookingId: payment.bookingId,
      amountMinor: payment.amountMinor,
      confirmedNow,
      invoiceNumber: invoice?.number ?? null,
    });
  }

  /**
   * Records that money went back — `UC-B13` (`TP-52`).
   *
   * Three things, and no fourth:
   *
   *   - The booking's running total comes **down** by what was returned, and its payment status
   *     becomes `refunded`.
   *   - The payment the refund came out of is marked `refunded`, which is what stops the same
   *     money being sent back twice (`payment.ts` says so in its own transition table).
   *   - Nothing else. **The booking's status is not touched**: it was cancelled before this
   *     refund was ever sent (`D59`), and a refund that arrived at a booking somebody had since
   *     rebooked must not cancel it a second time.
   *
   * **No invoice and no credit note here.** The credit note is issued with the cancellation, for
   * the whole refund the policy decided, so one cancellation leaves one note however many
   * transactions the money comes out of (`D57`, `D59`). Issuing one per settled refund would
   * number two documents for one correction.
   *
   * **No email either**, and that is a decision rather than an omission: the customer was told
   * the figure and the reason when they cancelled, and the credit note in their invoice list is
   * the durable record (`TP-51`). A second message naming the same number is noise.
   */
  private async refundApplied(
    tx: PrismaTransaction,
    payment: PaymentRow,
    next: 'succeeded' | 'failed',
  ): Promise<void> {
    if (next === 'failed') {
      // Nobody is watching a row. The money is still owed — the credit note says so — and
      // returning it another way is a staff action (`UC-S15`), so this has to be loud.
      this.logger.error(
        `Refund ${payment.id} of ${payment.amountMinor} was refused by the provider. ` +
          'The credit note stands and the money is still owed.',
        undefined,
        'payments',
      );

      return;
    }

    const booking = await tx.booking.findUniqueOrThrow({
      where: { id: payment.bookingId },
      select: { paidMinor: true },
    });

    await tx.booking.update({
      where: { id: payment.bookingId },
      data: {
        // Floored, because a total that reads below zero is a report nobody can explain. It
        // cannot happen — `allocateRefund` never plans more than the payments hold — and a
        // guarantee worth having is one the column cannot break.
        paidMinor: Math.max(booking.paidMinor - payment.amountMinor, 0),
        paymentStatus: 'refunded',
      },
    });

    if (payment.refundForId !== null) {
      // `succeeded → refunded`, through the state machine like every other move. Two partial
      // refunds against one payment mark it once: the marker says "money has gone back against
      // this", not "all of it has" (`payment.ts`).
      const original = await tx.payment.findUniqueOrThrow({
        where: { id: payment.refundForId },
        select: { status: true },
      });

      if (original.status === 'succeeded') {
        assertPaymentMove('succeeded', 'refunded');
        await tx.payment.update({ where: { id: payment.refundForId }, data: { status: 'refunded' } });
      }
    }
  }
}

/** A unique violation on `payment_events.provider_event_id`, as Prisma 7 reports one. */
function isDuplicateEvent(error: unknown): boolean {
  return (error as { code?: string }).code === 'P2002';
}
