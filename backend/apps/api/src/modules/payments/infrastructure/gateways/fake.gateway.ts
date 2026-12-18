import { Injectable } from '@nestjs/common';
import { DomainError } from '@tourpass/shared';

import type {
  GatewayEvent,
  PaymentGateway,
  PaymentIntent,
  PaymentIntentRequest,
} from '../../application/ports.js';

/**
 * A payment provider that does exactly what the test tells it to.
 *
 * `D28`: *"deterministic, used by every automated test. It can be told to succeed, fail, time
 * out, and send the same webhook twice, so the idempotency and timeout rules are tested
 * properly rather than hoped for."* That sentence is the specification for this file.
 *
 * It is also how the whole of `TP-6` is demonstrated before `D27` produces a company and `D18`
 * a merchant account — the payment step is real code against a real port, and only the adapter
 * behind it is pretend.
 *
 * **It must never be selectable in production.** `env.schema.ts` refuses it there and the API
 * refuses to start, rather than quietly accepting fake payments (`D28`).
 */
@Injectable()
export class FakeGateway implements PaymentGateway {
  readonly name = 'fake';

  /** What the next `createIntent` should do. A test sets this; nothing else does. */
  private behaviour: 'succeed' | 'fail' | 'timeout' = 'succeed';

  /** Every intent it has made, by reference, so a callback can be built from a real one. */
  private readonly intents = new Map<string, PaymentIntentRequest>();

  /** Tells it what to do next. Returns itself so a test can chain. */
  willSucceed(): this {
    this.behaviour = 'succeed';
    return this;
  }

  willFail(): this {
    this.behaviour = 'fail';
    return this;
  }

  /**
   * The next call never answers.
   *
   * A provider that hangs is not the same as one that refuses: the money may still have moved,
   * and the caller has to decide what to do about a payment it cannot see the result of. The
   * only way to test that is to be able to cause it.
   */
  willTimeOut(): this {
    this.behaviour = 'timeout';
    return this;
  }

  async createIntent(request: PaymentIntentRequest): Promise<PaymentIntent> {
    if (this.behaviour === 'timeout') {
      throw new DomainError('UPSTREAM_FAILED', 'The payment provider did not answer.', {
        provider: this.name,
        reference: request.reference,
      });
    }

    this.intents.set(request.reference, request);

    return Promise.resolve({
      providerRef: `fake_${request.reference}`,
      // Not a real address: a test that followed it would be testing the internet.
      checkoutUrl: `https://fake-gateway.invalid/pay/${request.reference}`,
      expiresAt: null,
    });
  }

  /**
   * The callback this provider would send for an intent it made.
   *
   * **Call it twice and it returns the same `providerEventId`**, which is what makes the
   * repeated-webhook rule testable: `TP-101` must ignore the second, and it can only prove that
   * if the second is genuinely identical.
   */
  callbackFor(
    reference: string,
    outcome: 'succeeded' | 'failed' = 'succeeded',
  ): {
    rawBody: string;
    query: Record<string, string>;
  } {
    const request = this.intents.get(reference);
    if (!request) {
      throw new DomainError('NOT_FOUND', 'No fake intent with that reference.', { reference });
    }

    const body = {
      type: 'TRANSACTION',
      obj: {
        id: `fake_event_${reference}`,
        success: outcome === 'succeeded',
        amount_cents: request.amount.amountMinor,
        currency: request.amount.currency,
        order: { merchant_order_id: reference },
        data: { message: outcome === 'succeeded' ? 'Approved' : 'Declined by the issuer' },
      },
    };

    return { rawBody: JSON.stringify(body), query: { hmac: 'fake-signature-not-checked' } };
  }

  verifyAndParse(callback: { rawBody: string; query: Record<string, string> }): GatewayEvent {
    const parsed = JSON.parse(callback.rawBody) as {
      obj?: {
        id?: string;
        success?: boolean;
        amount_cents?: number;
        currency?: string;
        order?: { merchant_order_id?: string };
        data?: { message?: string };
      };
    };

    const transaction = parsed.obj;
    const reference = transaction?.order?.merchant_order_id;

    // Fails closed, like the real one: a callback this gateway cannot read is refused, not
    // guessed at. A test that sends rubbish should see a refusal, not a booking marked paid.
    if (!transaction || typeof reference !== 'string') {
      throw new DomainError('VALIDATION_FAILED', 'That is not a callback this gateway made.', {
        provider: this.name,
      });
    }

    const succeeded = transaction.success === true;

    return {
      providerEventId: transaction.id ?? `fake_event_${reference}`,
      reference,
      providerRef: `fake_${reference}`,
      outcome: succeeded ? 'succeeded' : 'failed',
      amount: {
        amountMinor: transaction.amount_cents ?? 0,
        currency: transaction.currency ?? 'USD',
      },
      failureReason: succeeded ? null : (transaction.data?.message ?? 'Declined'),
    };
  }
}
