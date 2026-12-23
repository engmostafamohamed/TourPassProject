import { Body, Controller, HttpCode, HttpStatus, Post, Req } from '@nestjs/common';
import { ApiExcludeController } from '@nestjs/swagger';
import { DomainError } from '@tourpass/shared';
import type { RawBodyRequest } from '@nestjs/common';
import type { Request } from 'express';

import { RecordBounceCommand, type DeliveryEvent } from '../../../modules/notifications/index.js';
import { ConfigService } from '../../../platform/config/config.service.js';
import { PinoLogger } from '../../../platform/logger/pino.logger.js';
import { verifyWebhookSignature } from '../../../platform/mail/index.js';

/**
 * Where Resend tells us what became of an email (`TP-53`, `UC-B14` criterion 3).
 *
 * **Signed, not authenticated**, the same as the Paymob callback and for the same reason: anyone
 * on the internet can POST here, and the signature is the only thing separating a real callback
 * from a forged one. Nothing is written until it passes — a forged callback that got through
 * could mark any customer's address dead and silence every email they are owed.
 *
 * The signature is over the **raw bytes**. `@Body()` is declared so Nest parses the JSON and
 * answers 400 to a malformed body before anything else runs, and the parsed value is then used
 * for the event while the digest is taken over what actually arrived.
 *
 * **It answers 200 to anything it accepted**, including an event it does not act on and a bounce
 * about a message we have no record of. A provider that gets anything else retries, and retrying
 * a callback that was handled correctly is a loop nobody benefits from.
 *
 * `@ApiExcludeController` — in no portal's contract. The only caller is Resend.
 */
@ApiExcludeController()
@Controller('webhooks/resend')
export class ResendWebhookController {
  constructor(
    private readonly recordBounce: RecordBounceCommand,
    private readonly config: ConfigService,
    private readonly logger: PinoLogger,
  ) {}

  @Post()
  @HttpCode(HttpStatus.OK)
  async receive(
    @Req() request: RawBodyRequest<Request>,
    @Body() body: DeliveryEvent,
  ): Promise<{ received: true }> {
    const secret = this.config.resendWebhookSecret;

    if (secret === undefined) {
      // Nothing to verify with, so nothing is believed. Refusing is the only safe answer: an
      // endpoint that accepted unsigned callbacks because it was not configured would be open
      // on every environment that has not set the secret yet, which is all of them today.
      this.logger.log('A Resend callback arrived with no signing secret configured', 'Outbox');

      throw new DomainError('FORBIDDEN', 'That callback cannot be verified.');
    }

    const headers = request.headers;
    const refusal = verifyWebhookSignature(secret, {
      id: header(headers['svix-id']),
      timestamp: header(headers['svix-timestamp']),
      signature: header(headers['svix-signature']),
      rawBody: request.rawBody?.toString('utf8') ?? '',
    });

    if (refusal !== null) {
      // Why, but not what differed. `stale` is the one worth seeing in a log: it means a real
      // callback was refused because a clock is wrong, which looks exactly like a forgery.
      this.logger.log(`A Resend callback was refused: ${refusal}`, 'Outbox');

      throw new DomainError('FORBIDDEN', 'That callback did not come from Resend.', { refusal });
    }

    await this.recordBounce.run(body);

    // Nothing about our state goes back. A caller who could learn from the answer whether a
    // message id exists could enumerate them, and this endpoint has no authentication.
    return { received: true };
  }
}

/** One header value as a string. Express gives a repeated header as an array. */
function header(value: string | string[] | undefined): string {
  if (Array.isArray(value)) return value[0] ?? '';

  return value ?? '';
}
