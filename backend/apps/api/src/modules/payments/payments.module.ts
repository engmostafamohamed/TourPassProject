import { Module } from '@nestjs/common';

import { ConfigModule, ConfigService } from '../../platform/config/index.js';
import { AuditModule } from '../audit/index.js';
import { BookingModule } from '../booking/index.js';
import { InvoicingModule } from '../invoicing/index.js';
import { ApplyPaymentEventCommand } from './application/commands/apply-payment-event.command.js';
import { CancelTripCommand } from './application/commands/cancel-trip.command.js';
import { CreatePaymentIntentCommand } from './application/commands/create-payment-intent.command.js';
import { HandleWebhookCommand } from './application/commands/handle-webhook.command.js';
import { ReconcilePaymentCommand } from './application/commands/reconcile-payment.command.js';
import { PaymentStatusQuery } from './application/queries/payment-status.query.js';
import { StalePaymentsQuery } from './application/queries/stale-payments.query.js';
import { ExpireHoldsJob } from './jobs/expire-holds.job.js';
import { ReconcilePaymentsJob } from './jobs/reconcile-payments.job.js';
import { PAYMENT_GATEWAY, type PaymentGateway } from './application/ports.js';
import { FakeGateway } from './infrastructure/gateways/fake.gateway.js';
import { PaymobGateway } from './infrastructure/gateways/paymob.gateway.js';

/**
 * Payments: the `payments` table, and the one port the rest of the product talks through.
 *
 * **The gateway is chosen once, here, from the environment** (`D28`). Nothing else in the
 * product knows which one it got — a command asks for `PAYMENT_GATEWAY` and gets whichever is
 * configured, which is the whole reason the port exists.
 *
 * `fake` cannot be chosen in production: `env.schema.ts` refuses it and the API does not start.
 * This factory therefore never has to defend against it, and does not pretend to.
 */
@Module({
  // `AuditModule` because a payment that disagrees with the provider is flagged for Finance in
  // `audit_log`, inside the same transaction as the payment it is about (`UC-J05`, `TP-80`).
  imports: [ConfigModule, AuditModule, BookingModule, InvoicingModule],
  providers: [
    HandleWebhookCommand,
    ApplyPaymentEventCommand,
    CreatePaymentIntentCommand,
    // `UC-B13`, here for the same reason `ExpireHoldsJob` is: cancelling a trip has to release
    // seats *and* refund transactions, and this is the only module allowed to see both halves.
    CancelTripCommand,
    ReconcilePaymentCommand,
    PaymentStatusQuery,
    StalePaymentsQuery,
    // `UC-J01`. It is a provider of this module because this is the only module allowed to see
    // both halves of it; only the worker ever runs it, because only the worker has `JobRunner`.
    ExpireHoldsJob,
    // `UC-J05`, the daily reconciliation. Same reasoning as `ExpireHoldsJob`.
    ReconcilePaymentsJob,
    FakeGateway,
    PaymobGateway,
    {
      provide: PAYMENT_GATEWAY,
      inject: [ConfigService, FakeGateway, PaymobGateway],
      useFactory: (config: ConfigService, fake: FakeGateway, paymob: PaymobGateway): PaymentGateway =>
        config.paymentGateway === 'paymob' ? paymob : fake,
    },
  ],
  exports: [
    PAYMENT_GATEWAY,
    FakeGateway,
    HandleWebhookCommand,
    ApplyPaymentEventCommand,
    CreatePaymentIntentCommand,
    CancelTripCommand,
    ReconcilePaymentCommand,
    PaymentStatusQuery,
    StalePaymentsQuery,
  ],
})
export class PaymentsModule {}
