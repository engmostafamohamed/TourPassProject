import { Inject, Injectable, Logger } from '@nestjs/common';
import { DomainError } from '@tourpass/shared';

import { PrismaService } from '../../../../platform/database/prisma.service.js';
import { assertBookingMove } from '../../../booking/index.js';
import { assertPaymentMove } from '../../domain/payment.js';
import { PAYMENT_GATEWAY, type GatewayEvent, type PaymentGateway } from '../ports.js';

/** What the caller is told, so a controller can answer without reading the database again. */
export interface WebhookOutcome {
  /** False when this event had already been handled — the second delivery of the same thing. */
  handled: boolean;
  reference: string;
  outcome: 'succeeded' | 'failed';
}

/**
 * Takes a payment provider's callback and makes it true of our rows.
 *
 * `TP-101`'s three requirements, and the order is the requirement:
 *
 *   1. **The signature is verified** — by the gateway, over the raw bytes, before anything else
 *      happens. An unverified callback is not a payment, it is a stranger's HTTP request.
 *   2. **Every event is stored before it runs.** `PaymentEvent` is written first, so a crash
 *      halfway through leaves a record that something arrived rather than nothing at all. The
 *      row is the evidence; the booking change is the consequence.
 *   3. **A repeated event id is ignored.** `PaymentEvent.providerEventId` is unique, and the
 *      insert is what detects the repeat — not a query beforehand, which two simultaneous
 *      deliveries would both pass.
 *
 * Providers retry. Paymob will send the same callback again if ours is slow to answer, and a
 * handler that acted twice would mark a deposit paid twice and confirm a booking that had
 * already been confirmed — which `assertPaymentMove` would then refuse, turning a duplicate
 * into a 500 and an alert at three in the morning.
 */
@Injectable()
export class HandleWebhookCommand {
  private readonly logger = new Logger('payments');

  constructor(
    private readonly prisma: PrismaService,
    @Inject(PAYMENT_GATEWAY) private readonly gateway: PaymentGateway,
  ) {}

  async run(callback: { rawBody: string; query: Record<string, string> }): Promise<WebhookOutcome> {
    // Throws on a bad signature. Deliberately before anything is written: a forged callback
    // should leave no trace in `payment_events`, or the table becomes a place anyone can write.
    const event = this.gateway.verifyAndParse(callback);

    const payment = await this.prisma.payment.findFirst({
      where: { idempotencyKey: event.reference },
      select: { id: true, status: true, amountMinor: true, bookingId: true },
    });

    if (!payment) {
      // Verified, so it really is from the provider — but about something we have no record of.
      // Worth a log and a 404 rather than silence: it means a payment row was lost, or two
      // environments share a merchant account and this callback belongs to the other one.
      throw new DomainError('NOT_FOUND', 'No payment with that reference.', {
        reference: event.reference,
      });
    }

    return this.prisma.$transaction(async (tx) => {
      try {
        await tx.paymentEvent.create({
          data: {
            paymentId: payment.id,
            providerEventId: event.providerEventId,
            signatureValid: true,
            payload: JSON.parse(callback.rawBody) as object,
          },
        });
      } catch (error) {
        if (!isDuplicateEvent(error)) throw error;

        // The same delivery again. Nothing is touched and the provider is told everything is
        // fine, because from its side it is: the first one was handled.
        this.logger.log(`Ignored a repeated payment event ${event.providerEventId}`);

        return { handled: false, reference: event.reference, outcome: event.outcome };
      }

      await this.applyTo(tx, payment, event);

      await tx.paymentEvent.update({
        where: { providerEventId: event.providerEventId },
        data: { processedAt: new Date() },
      });

      return { handled: true, reference: event.reference, outcome: event.outcome };
    });
  }

  /**
   * Moves the payment, and the booking with it.
   *
   * Both moves go through the state machines `TP-370` declared, so a provider reporting success
   * after it reported failure is refused by name (`PAYMENT_STATE_INVALID`) rather than quietly
   * overwriting a row.
   */
  private async applyTo(
    tx: Parameters<Parameters<PrismaService['$transaction']>[0]>[0],
    payment: { id: string; status: string; amountMinor: number; bookingId: string },
    event: GatewayEvent,
  ): Promise<void> {
    const next = event.outcome === 'succeeded' ? 'succeeded' : 'failed';
    assertPaymentMove(payment.status as 'pending', next);

    await tx.payment.update({ where: { id: payment.id }, data: { status: next } });

    if (next === 'failed') {
      // `D31 §2`, read out of the data: all four bookings with a failed payment sit in
      // `pending_payment` with their hold already lapsed. A failed card does not un-ask for the
      // money, so the booking does not move back to `held`; a retry is a new `Payment` row.
      return;
    }

    const booking = await tx.booking.findUniqueOrThrow({
      where: { id: payment.bookingId },
      select: { status: true, paidMinor: true, totalMinor: true },
    });

    const paidMinor = booking.paidMinor + payment.amountMinor;

    assertBookingMove(booking.status as 'held' | 'pending_payment', 'confirmed');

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
  }
}

/** A unique violation on `payment_events.provider_event_id`, as Prisma 7 reports one. */
function isDuplicateEvent(error: unknown): boolean {
  return (error as { code?: string }).code === 'P2002';
}
