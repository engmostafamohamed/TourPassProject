import { Injectable } from '@nestjs/common';
import { DomainError } from '@tourpass/shared';

import { ConfigService } from '../../../../platform/config/index.js';
import type {
  GatewayEvent,
  PaymentGateway,
  PaymentIntent,
  PaymentIntentRequest,
} from '../../application/ports.js';
import { missingFields, verifyPaymobHmac } from './paymob-hmac.js';

/**
 * Paymob, behind the port (`D1`, `D28`).
 *
 * ## What this is written from, and what it is not
 *
 * The request and response shapes below come from **Paymob's own Postman collection**
 * (`PaymobAccept/API-Postman-Collections`, linked from their Intention APIs page) and their
 * Create Intention page, both read on 2026-12-18. The path, the `Token` header, the cents, the
 * required `billing_data` fields and the `client_secret` are all theirs.
 *
 * **Nothing here has been run against Paymob.** `D27` has produced no company, so `D18` has
 * produced no merchant account, so there are no credentials — not even sandbox ones. This is
 * an adapter written from a published contract and **checked against nothing**, which is a
 * different thing from a working integration and is said so on `TP-100`.
 *
 * Two consequences, both deliberate:
 *
 *   - It **refuses to start** without its three secrets, rather than failing on the first
 *     booking somebody tries to pay for.
 *   - The HMAC field order it verifies with is not vendor-published — see `paymob-hmac.ts`.
 *     The first real sandbox callback settles that, and until then the rule is to refuse
 *     anything that does not verify.
 *
 * Refunds, voids and transaction inquiry are **not here**. Their pages were not reachable, and
 * an invented refund endpoint is worse than none: it would look finished.
 */
@Injectable()
export class PaymobGateway implements PaymentGateway {
  readonly name = 'paymob';

  constructor(private readonly config: ConfigService) {}

  /**
   * Egypt's host. Paymob has one per region and **the same host serves test and live** — the
   * keys decide which, which is why there is no sandbox URL to configure.
   */
  private get baseUrl(): string {
    return this.config.paymobBaseUrl;
  }

  async createIntent(request: PaymentIntentRequest): Promise<PaymentIntent> {
    const response = await fetch(`${this.baseUrl}/v1/intention/`, {
      method: 'POST',
      headers: {
        // Their word, not "Bearer". `Authorization: Token sk_live_…`.
        authorization: `Token ${this.config.paymobSecretKey}`,
        'content-type': 'application/json',
      },
      body: JSON.stringify({
        // Cents. Minor units are what the whole product holds, so nothing is converted here —
        // which is the point of holding them (`CLAUDE.md`).
        amount: request.amount.amountMinor,
        currency: request.amount.currency,
        payment_methods: this.config.paymobIntegrationIds,
        // Paymob checks that the items add up to `amount` when items are sent.
        items: request.lines.map((line) => ({
          name: line.name,
          amount: line.amountMinor,
          quantity: line.quantity,
        })),
        billing_data: {
          first_name: request.payer.firstName,
          last_name: request.payer.lastName,
          email: request.payer.email,
          // Required. An intention without it is refused with a 400.
          phone_number: request.payer.phone,
        },
        // Comes back as `order.merchant_order_id`, which is how the callback is matched to us.
        special_reference: request.reference,
        notification_url: request.notificationUrl,
        redirection_url: request.returnUrl,
      }),
    });

    if (!response.ok) {
      // The body carries Paymob's own reason — a wrong integration id, a missing billing field.
      // It goes to the log, never to the traveller.
      throw new DomainError('UPSTREAM_FAILED', 'Paymob refused to create the payment.', {
        status: response.status,
        detail: await response.text().catch(() => ''),
        reference: request.reference,
      });
    }

    const intention = (await response.json()) as { id?: string; client_secret?: string };

    if (!intention.client_secret || !intention.id) {
      throw new DomainError('UPSTREAM_FAILED', 'Paymob answered without a client secret.', {
        reference: request.reference,
      });
    }

    return {
      providerRef: intention.id,
      checkoutUrl: `${this.baseUrl}/unifiedcheckout/?publicKey=${encodeURIComponent(
        this.config.paymobPublicKey,
      )}&clientSecret=${encodeURIComponent(intention.client_secret)}`,
      // Paymob takes an `expiration` in seconds; it does not return a date, and guessing one
      // from the request would be our clock pretending to be theirs.
      expiresAt: null,
    };
  }

  /**
   * Reads a **processed** callback — the server-to-server POST, and the only one to believe.
   *
   * Paymob's own documentation says of the browser redirect: *"Don't use the transaction
   * response callback to update your order status."* It is a URL the visitor's own browser is
   * sent to, so anybody can call it with anything.
   */
  verifyAndParse(callback: { rawBody: string; query: Record<string, string> }): GatewayEvent {
    const parsed = JSON.parse(callback.rawBody) as {
      obj?: Record<string, unknown>;
    };

    const transaction = parsed.obj;
    if (!transaction) {
      throw new DomainError('VALIDATION_FAILED', 'The callback has no transaction in it.', {
        provider: this.name,
      });
    }

    // Documented as a query parameter; the body is accepted as well, because the one official
    // sentence about it and one of the two SDKs disagree, and refusing a real callback over
    // that would be the costlier mistake. Either way it is verified before it is believed.
    const received = callback.query['hmac'] ?? String(transaction['hmac'] ?? '');

    if (!verifyPaymobHmac(transaction, received, this.config.paymobHmacSecret)) {
      throw new DomainError('FORBIDDEN', 'That callback did not come from Paymob.', {
        provider: this.name,
        // Which fields were absent, because a missing one changes the digest and this is the
        // first thing to look at when a real callback is refused for the first time.
        missing: missingFields(transaction),
      });
    }

    const order = transaction['order'] as { merchant_order_id?: unknown } | undefined;
    const reference = order?.merchant_order_id;

    if (typeof reference !== 'string' || reference === '') {
      throw new DomainError('VALIDATION_FAILED', 'The callback carries no reference of ours.', {
        provider: this.name,
      });
    }

    const succeeded = transaction['success'] === true;
    const data = transaction['data'] as { message?: unknown } | undefined;

    return {
      providerEventId: String(transaction['id']),
      reference,
      providerRef: String(transaction['id']),
      outcome: succeeded ? 'succeeded' : 'failed',
      amount: {
        amountMinor: Number(transaction['amount_cents'] ?? 0),
        currency: String(transaction['currency'] ?? ''),
      },
      failureReason: succeeded ? null : String(data?.message ?? 'Declined'),
    };
  }
}
