import { Injectable } from '@nestjs/common';
import { DomainError } from '@tourpass/shared';

import type {
  GatewayEvent,
  GatewayPaymentRecord,
  Money,
  PaymentGateway,
  PaymentIntent,
  PaymentIntentRequest,
  RefundRequest,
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

  /**
   * References this provider will admit to, when asked (`findPayment`).
   *
   * Separate from `behaviour` because they are different questions. `behaviour` is what happens
   * when a traveller pays; this is what the provider *says afterwards* — and the case `UC-J01`
   * exists for is precisely the one where those two disagree: the money went through and we
   * never heard.
   */
  private readonly settled = new Map<string, 'succeeded' | 'failed'>();

  /**
   * What the provider says it actually took, where that is **not** what we asked for.
   *
   * The fifth scriptable behaviour, added for `UC-J05` (`TP-80`). `D28` names four — succeed,
   * fail, time out, repeat the webhook — and criterion 2 needs a fifth: a provider that answers
   * with a *different figure*. Without it the amount comparison is untestable, because
   * `findPayment` otherwise reads the amount straight back off the intent we created, so the two
   * sides can never disagree.
   */
  private readonly settledAmount = new Map<string, Money>();

  /** The next `findPayment` on this reference says the provider is unreachable. */
  private unreachable = new Set<string>();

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

  /**
   * Says that the money for this reference reached the provider, whatever we were told.
   *
   * This is the missed webhook, which is the whole subject of `UC-J01`: nothing in our rows says
   * the payment succeeded, and the provider's own records say it did.
   */
  hasSettled(
    reference: string,
    outcome: 'succeeded' | 'failed' = 'succeeded',
    /** What it says it took, when that differs from what we asked for (`TP-80`). */
    amount?: Money,
  ): this {
    this.settled.set(reference, outcome);
    if (amount !== undefined) this.settledAmount.set(reference, amount);
    return this;
  }

  /** The next `findPayment` on this reference throws, as a provider that is down would. */
  cannotBeAsked(reference: string): this {
    this.unreachable.add(reference);
    return this;
  }

  /** What the next refund does. Its own switch: giving money back can fail where taking it did not. */
  private refundBehaviour: 'succeed' | 'fail' | 'timeout' = 'succeed';

  /** Every refund it was asked for, newest last, so a test can read what was actually sent. */
  readonly refunds: RefundRequest[] = [];

  refundWillFail(): this {
    this.refundBehaviour = 'fail';
    return this;
  }

  refundWillTimeOut(): this {
    this.refundBehaviour = 'timeout';
    return this;
  }

  refundWillSucceed(): this {
    this.refundBehaviour = 'succeed';
    return this;
  }

  /**
   * Gives money back, and answers with the outcome rather than a callback (`D59`).
   *
   * The `providerEventId` is built from **our refund reference**, so two refunds on one booking
   * are two events and a repeat of either is recognised as the same one.
   */
  async refund(request: RefundRequest): Promise<GatewayPaymentRecord> {
    await Promise.resolve();

    if (this.refundBehaviour === 'timeout') {
      throw new DomainError('UPSTREAM_FAILED', 'The payment provider did not answer.', {
        provider: this.name,
        reference: request.reference,
      });
    }

    this.refunds.push(request);
    const succeeded = this.refundBehaviour === 'succeed';

    return {
      event: {
        providerEventId: `fake_refund_${request.reference}`,
        reference: request.reference,
        providerRef: `fake_refund_${request.reference}`,
        outcome: succeeded ? 'succeeded' : 'failed',
        amount: request.amount,
        failureReason: succeeded ? null : 'The provider refused the refund',
      },
      raw: { source: 'fake-refund', reference: request.reference, of: request.providerRef },
    };
  }

  /**
   * What the provider says about a reference when it is asked.
   *
   * Returns `null` for a reference it has no record of being paid — which is every reference by
   * default, so a test that arranges nothing gets "nobody paid", the answer the job is usually
   * acting on.
   *
   * The `providerEventId` is **the same string `callbackFor` uses**, deliberately. It is what a
   * test needs to show that an inquiry and a late callback about one transaction are recognised
   * as one event rather than two.
   */
  // `async`, so a refusal arrives as a **rejected promise** and not as a synchronous throw. The
  // real adapter's failures all come out of `fetch`, so they can only be rejections; a fake that
  // threw before returning one would behave differently from the thing it stands in for, which
  // is the fault this repository has shipped twice already.
  async findPayment(reference: string): Promise<GatewayPaymentRecord | null> {
    await Promise.resolve();

    if (this.unreachable.has(reference)) {
      this.unreachable.delete(reference);
      throw new DomainError('UPSTREAM_FAILED', 'The payment provider did not answer.', {
        provider: this.name,
        reference,
      });
    }

    const outcome = this.settled.get(reference);
    if (!outcome) return null;

    const request = this.intents.get(reference);

    return {
      event: {
        providerEventId: `fake_event_${reference}`,
        reference,
        providerRef: `fake_${reference}`,
        outcome,
        amount: this.settledAmount.get(reference) ?? request?.amount ?? { amountMinor: 0, currency: 'USD' },
        failureReason: outcome === 'succeeded' ? null : 'Declined by the issuer',
      },
      raw: { source: 'fake-inquiry', reference, outcome },
    };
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
