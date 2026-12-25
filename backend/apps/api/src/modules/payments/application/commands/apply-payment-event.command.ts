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
}

/** A unique violation on `payment_events.provider_event_id`, as Prisma 7 reports one. */
function isDuplicateEvent(error: unknown): boolean {
  return (error as { code?: string }).code === 'P2002';
}
