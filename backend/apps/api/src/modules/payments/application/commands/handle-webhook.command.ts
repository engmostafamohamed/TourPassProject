import { Inject, Injectable } from '@nestjs/common';
import { DomainError } from '@tourpass/shared';

import { PrismaService } from '../../../../platform/database/prisma.service.js';
import { PAYMENT_GATEWAY, type PaymentGateway } from '../ports.js';
import { ApplyPaymentEventCommand } from './apply-payment-event.command.js';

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
 *   2. **Every event is stored before it runs**, and
 *   3. **a repeated event id is ignored.**
 *
 * Two and three are `ApplyPaymentEventCommand`'s, since `UC-J01` became their second caller
 * (`TP-76`): a payment that is found by asking the provider has to end in exactly the same rows
 * as one the provider announced. What is left here is the part only a callback has — a signature,
 * and a reference that arrived from outside and has to be matched to a payment we know about.
 *
 * Providers retry. Paymob will send the same callback again if ours is slow to answer, and a
 * handler that acted twice would mark a deposit paid twice and confirm a booking that had
 * already been confirmed — which `assertPaymentMove` would then refuse, turning a duplicate
 * into a 500 and an alert at three in the morning.
 */
@Injectable()
export class HandleWebhookCommand {
  constructor(
    private readonly prisma: PrismaService,
    @Inject(PAYMENT_GATEWAY) private readonly gateway: PaymentGateway,
    private readonly apply: ApplyPaymentEventCommand,
  ) {}

  async run(callback: { rawBody: string; query: Record<string, string> }): Promise<WebhookOutcome> {
    // Throws on a bad signature. Deliberately before anything is written: a forged callback
    // should leave no trace in `payment_events`, or the table becomes a place anyone can write.
    const event = this.gateway.verifyAndParse(callback);

    const payment = await this.prisma.payment.findFirst({
      where: { idempotencyKey: event.reference },
      select: {
        id: true,
        status: true,
        amountMinor: true,
        currency: true,
        bookingId: true,
        kind: true,
        refundForId: true,
      },
    });

    if (!payment) {
      // Verified, so it really is from the provider — but about something we have no record of.
      // Worth a log and a 404 rather than silence: it means a payment row was lost, or two
      // environments share a merchant account and this callback belongs to the other one.
      throw new DomainError('NOT_FOUND', 'No payment with that reference.', {
        reference: event.reference,
      });
    }

    const { handled } = await this.apply.run(payment, event, {
      payload: JSON.parse(callback.rawBody) as object,
      signatureValid: true,
    });

    return { handled, reference: event.reference, outcome: event.outcome };
  }
}
