import { Inject, Injectable } from '@nestjs/common';

import { PrismaService } from '../../../../platform/database/prisma.service.js';
import { PinoLogger } from '../../../../platform/logger/pino.logger.js';
import { PAYMENT_GATEWAY, type PaymentGateway } from '../ports.js';
import { ApplyPaymentEventCommand } from './apply-payment-event.command.js';

/**
 * What asking the provider turned out to mean for one booking.
 *
 * `unknown` is a first-class answer and the reason this type is not a boolean. A caller that
 * cannot tell the difference between "the provider says nobody paid" and "the provider did not
 * answer" will eventually cancel a paid booking.
 */
export type Reconciliation = 'paid' | 'unpaid' | 'unknown';

/**
 * Asks the provider what became of a booking's outstanding payments, and records any answer.
 *
 * This is the **"Paymob is checked first"** half of `UC-J01` (`TP-76`), and it exists because a
 * webhook can go missing: Paymob took the money, their callback never reached us — a bad
 * minute on the network, a deploy, a certificate — and our rows still say `pending`. Expiring
 * that hold would take the seats off somebody who has paid for them, which is the single worst
 * thing the booking flow can do.
 *
 * It records through `ApplyPaymentEventCommand`, the same path a real callback takes, so a
 * booking confirmed this way is indistinguishable afterwards from one confirmed normally —
 * except in `payment_events`, where its row carries `signature_valid = false` and the provider's
 * own answer as its payload. That is the audit trail for "why is this booking confirmed when no
 * webhook ever arrived".
 */
@Injectable()
export class ReconcilePaymentCommand {
  constructor(
    private readonly prisma: PrismaService,
    @Inject(PAYMENT_GATEWAY) private readonly gateway: PaymentGateway,
    private readonly apply: ApplyPaymentEventCommand,
    private readonly logger: PinoLogger,
  ) {}

  /**
   * Checks every payment still pending on this booking.
   *
   * There is usually one. There can be several — each attempt is its own row (`TP-45`) — and a
   * card that was declined and then retried leaves one pending row per attempt the provider
   * never answered for. **The first success wins and the rest are left alone**: the booking is
   * confirmed, and asking about the others would only risk crediting a second payment against a
   * booking that is already paid.
   */
  async run(bookingId: string): Promise<Reconciliation> {
    const pending = await this.prisma.payment.findMany({
      // **Never a refund** (`TP-52`). `findPayment` asks Paymob by `merchant_order_id`, which a
      // refund has none of — it is a transaction against an order, not an order — so asking
      // about one would either answer nothing or answer about the payment being given back.
      where: { bookingId, status: 'pending', kind: { not: 'refund' }, idempotencyKey: { not: null } },
      orderBy: { createdAt: 'desc' },
      select: {
        id: true,
        status: true,
        amountMinor: true,
        currency: true,
        bookingId: true,
        kind: true,
        refundForId: true,
        idempotencyKey: true,
      },
    });

    // Nothing was ever asked of the provider, so there is nothing it could know. A booking that
    // never reached a checkout is the ordinary case of this, and `unpaid` is the truth about it.
    if (pending.length === 0) return 'unpaid';

    let verdict: Reconciliation = 'unpaid';

    for (const payment of pending) {
      const reference = payment.idempotencyKey;
      if (reference === null) continue;

      let record;
      try {
        record = await this.gateway.findPayment(reference);
      } catch (error) {
        // Could not find out. Said once, at `warn`, because the consequence is a hold that does
        // not expire — and a run of these means seats are silently staying blocked.
        this.logger.warn(
          `Could not ask ${this.gateway.name} about payment ${reference}: ${messageOf(error)}`,
          'Reconcile',
        );
        verdict = 'unknown';
        continue;
      }

      if (!record) continue;

      await this.apply.run(payment, record.event, {
        payload: asJson(record.raw),
        signatureValid: false,
      });

      if (record.event.outcome === 'succeeded') {
        this.logger.log(
          `Payment ${reference} had succeeded at ${this.gateway.name} without a webhook`,
          'Reconcile',
        );

        return 'paid';
      }
    }

    return verdict;
  }
}

const messageOf = (error: unknown): string =>
  error instanceof Error ? error.message : JSON.stringify(error);

/**
 * The provider's answer, in a shape a `Json` column takes.
 *
 * A provider that answered with a bare string or a number is not something to crash on while
 * deciding whether somebody paid, so it is wrapped rather than refused.
 */
const asJson = (raw: unknown): object => (typeof raw === 'object' && raw !== null ? raw : { answer: raw });
