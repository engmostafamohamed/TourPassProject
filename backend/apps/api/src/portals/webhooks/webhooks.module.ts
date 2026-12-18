import { Module } from '@nestjs/common';

import { PaymentsModule } from '../../modules/payments/index.js';
import { PaymobWebhookController } from './paymob/paymob-webhook.controller.js';

/**
 * `/api/v1/webhooks/…`: signed calls from providers.
 *
 * The third portal, and the only one with no human on the other end. It holds HTTP and nothing
 * else — the rules are `modules/payments`', as they are in every other portal.
 */
@Module({
  imports: [PaymentsModule],
  controllers: [PaymobWebhookController],
})
export class WebhooksModule {}
