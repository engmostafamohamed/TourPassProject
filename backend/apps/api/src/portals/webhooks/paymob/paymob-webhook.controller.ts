import { Body, Controller, HttpCode, HttpStatus, Post, Query, Req } from '@nestjs/common';
import { ApiExcludeController } from '@nestjs/swagger';
import type { RawBodyRequest } from '@nestjs/common';
import type { Request } from 'express';

import { HandleWebhookCommand } from '../../../modules/payments/index.js';

/**
 * Where Paymob tells us what happened to a payment.
 *
 * **Signed, not authenticated.** There is no session and no API key: anyone on the internet can
 * POST here, and the only thing separating a real callback from a forged one is the HMAC. So the
 * signature is checked first, over the **raw bytes**, and nothing is written until it passes.
 *
 * `@ApiExcludeController` — this is not in any portal's contract. The only caller is Paymob, it
 * reads our `notification_url` from the intention we created, and publishing the shape of a
 * webhook endpoint in a public document is an invitation.
 *
 * **It answers 200 to a repeat.** A provider that gets anything else retries, and retrying a
 * callback that was already handled correctly is a loop nobody benefits from. `handled: false`
 * is for our own logs, not for Paymob.
 */
@ApiExcludeController()
@Controller('webhooks/paymob')
export class PaymobWebhookController {
  constructor(private readonly handleWebhook: HandleWebhookCommand) {}

  @Post()
  @HttpCode(HttpStatus.OK)
  async receive(
    @Req() request: RawBodyRequest<Request>,
    @Query() query: Record<string, string>,
    // Declared so Nest parses and we get a 400 on malformed JSON before anything else runs.
    // The *value* is ignored on purpose: the signature is over the bytes, and a re-serialised
    // object is a different string to a digest even when it is the same object to a reader.
    @Body() _parsed: unknown,
  ): Promise<{ received: true }> {
    const rawBody = request.rawBody?.toString('utf8') ?? '';

    await this.handleWebhook.run({ rawBody, query });

    // Nothing about our state goes back. A caller that can learn whether a reference exists by
    // reading the answer can enumerate references, and this endpoint has no authentication.
    return { received: true };
  }
}
