import { Module } from '@nestjs/common';

import { NotificationsModule } from '../../modules/notifications/index.js';
import { PaymentsModule } from '../../modules/payments/index.js';
import { PaymobWebhookController } from './paymob/paymob-webhook.controller.js';
import { ResendWebhookController } from './resend/resend-webhook.controller.js';

/**
 * `/api/v1/webhooks/…`: signed calls from providers.
 *
 * The third portal, and the only one with no human on the other end. It holds HTTP and nothing
 * else — the rules belong to `modules/payments` and `modules/notifications`, as they do in every
 * other portal.
 *
 * Both endpoints are signed and neither is in a contract: the callers are Paymob and Resend, who
 * read the address from what we gave them, and publishing the shape of an unauthenticated
 * endpoint in a public document is an invitation.
 */
@Module({
  imports: [NotificationsModule, PaymentsModule],
  controllers: [PaymobWebhookController, ResendWebhookController],
})
export class WebhooksModule {}
