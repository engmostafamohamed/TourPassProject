import { Module } from '@nestjs/common';

import { ConfigModule, ConfigService } from '../../platform/config/index.js';
import { BookingModule } from '../booking/index.js';
import { CreatePaymentIntentCommand } from './application/commands/create-payment-intent.command.js';
import { HandleWebhookCommand } from './application/commands/handle-webhook.command.js';
import { PaymentStatusQuery } from './application/queries/payment-status.query.js';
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
  imports: [ConfigModule, BookingModule],
  providers: [
    HandleWebhookCommand,
    CreatePaymentIntentCommand,
    PaymentStatusQuery,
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
    CreatePaymentIntentCommand,
    PaymentStatusQuery,
  ],
})
export class PaymentsModule {}
