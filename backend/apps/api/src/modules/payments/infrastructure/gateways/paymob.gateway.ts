import { Injectable } from '@nestjs/common';
import { DomainError } from '@tourpass/shared';

import { ConfigService } from '../../../../platform/config/index.js';
import type {
  GatewayEvent,
  GatewayPaymentRecord,
  PaymentGateway,
  PaymentIntent,
  PaymentIntentRequest,
  RefundRequest,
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
 * `findPayment` arrived with `TP-76` (`UC-J01` cannot be built without it) and `refund` with
 * `TP-52` (`UC-B13` cancels a trip and gives the money back). Both come from the same Postman
 * repository and neither has been run either. **A void is still not here**: it cancels a payment
 * the same day, before the provider settles it, and nothing in the product knows whether a
 * payment has settled — so it would be a second way to give money back, chosen on a fact we do
 * not hold. Paymob refunds a settled transaction, which is the only case a traveller cancelling
 * a trip can be in.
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
   * Asks Paymob what became of one of our references (`UC-J01`, `TP-76`).
   *
   * ## Where this comes from, and which part of it is a guess
   *
   * The **path and the body** are Paymob's own: `Transaction Inquiry API.postman_collection.json`
   * in `PaymobAccept/API-Postman-Collections`, read 2026-12-21, which has
   * `POST {base}/api/ecommerce/orders/transaction_inquiry` with a body of either
   * `{"order_id": …}` or `{"merchant_order_id": …}`. The second is the one we can use:
   * `merchant_order_id` is the `special_reference` we sent with the intention, and in the case
   * this method exists for — a callback that never arrived — Paymob's own ids are exactly what
   * we do not have.
   *
   * The **Authorization header is not on that request in their collection**, which carries only
   * `Content-Type`. `Token <secret key>` is used here because Paymob's *other* collection,
   * `Refund & Void & Capture APIs`, sends precisely that on its sibling endpoints
   * (`/api/acceptance/void_refund/refund`, `/void`, `/capture`), so it is the better-evidenced of
   * the two readings. The other is the older flow the same inquiry collection implies by shipping
   * a `Login` request and an `auth_token` variable: `POST /api/auth/tokens` with
   * `{"api_key": …}`, then `Authorization: Bearer <token>`. **If a real call answers 401, that is
   * what to try**, and it needs a fifth secret (`PAYMOB_API_KEY`) that nothing configures today.
   *
   * The **response shape is not published anywhere reachable**, so it is read defensively and
   * nothing is inferred from silence: an answer this adapter cannot read is a throw, never a
   * "not paid". The caller depends on that distinction — `UC-J01` cancels bookings.
   */
  async findPayment(reference: string): Promise<GatewayPaymentRecord | null> {
    const response = await fetch(`${this.baseUrl}/api/ecommerce/orders/transaction_inquiry`, {
      method: 'POST',
      headers: {
        authorization: `Token ${this.config.paymobSecretKey}`,
        'content-type': 'application/json',
      },
      body: JSON.stringify({ merchant_order_id: reference }),
    });

    // Their way of saying there is no such order, and the one definite "nothing was paid".
    if (response.status === 404) return null;

    if (!response.ok) {
      throw new DomainError('UPSTREAM_FAILED', 'Paymob would not say what became of that payment.', {
        provider: this.name,
        status: response.status,
        detail: await response.text().catch(() => ''),
        reference,
      });
    }

    const payload: unknown = await response.json();
    const transactions = transactionsIn(payload);

    if (transactions.length === 0) {
      throw new DomainError('UPSTREAM_FAILED', 'Paymob answered with no transaction in it.', {
        provider: this.name,
        reference,
      });
    }

    // One order may carry several transactions — a declined attempt and then a successful one.
    // **Any success means the money arrived**, which is the only reading that does not throw a
    // paid booking away because an earlier card was refused.
    const succeeded = transactions.find((transaction) => transaction['success'] === true);
    const failed = transactions.filter((transaction) => transaction['success'] === false).at(-1);
    const transaction = succeeded ?? failed;

    if (!transaction) {
      throw new DomainError('UPSTREAM_FAILED', 'Paymob did not say whether that payment worked.', {
        provider: this.name,
        reference,
      });
    }

    // Asked about one reference and told about another: refuse it rather than apply it to the
    // payment we happened to be looking at.
    const order = transaction['order'] as { merchant_order_id?: unknown } | undefined;
    const answered = order?.merchant_order_id;
    if (typeof answered === 'string' && answered !== reference) {
      throw new DomainError('UPSTREAM_FAILED', 'Paymob answered about a different reference.', {
        provider: this.name,
        reference,
        answered,
      });
    }

    return { event: this.eventFrom(transaction, reference), raw: payload };
  }

  /**
   * Gives money back against one transaction — `UC-B13` (`TP-52`).
   *
   * **Written from Paymob's own Postman collection, and never run against Paymob.** `TP-100` said
   * the refund endpoint was unreachable; `TP-76` found that it is in the very repository this
   * adapter was already written from — `PaymobAccept/API-Postman-Collections`, `Refund API`,
   * `POST /api/acceptance/void_refund/refund` with `{ transaction_id, amount_cents }` and
   * `Authorization: Token <secret key>`. That is where every field below comes from. `D27` has
   * produced no company, so no sandbox credentials exist and nothing here has been exercised,
   * exactly as nothing in `createIntent` has.
   *
   * **The transaction id, not the order.** Paymob refunds a transaction, so `providerRef` is what
   * it is given — which is why a booking's refund is allocated across the payments that made it
   * up (`D59`) rather than sent as one amount.
   *
   * **The answer is read here rather than waited for.** A refund's own callback is fired against
   * the original transaction and carries that order's reference, which would send
   * `HandleWebhookCommand` to the payment being refunded; so the outcome is taken from this
   * response, and the event row honestly records that no signature was checked (`D59`).
   */
  async refund(request: RefundRequest): Promise<GatewayPaymentRecord> {
    const response = await fetch(`${this.baseUrl}/api/acceptance/void_refund/refund`, {
      method: 'POST',
      headers: {
        authorization: `Token ${this.config.paymobSecretKey}`,
        'content-type': 'application/json',
      },
      body: JSON.stringify({
        transaction_id: request.providerRef,
        amount_cents: request.amount.amountMinor,
      }),
    });

    // **No `null` branch, unlike `findPayment`.** A 404 here is not "nothing was refunded", it is
    // "we asked Paymob to do something and it did not say whether it did" — which a caller must
    // never read as a completed refund, so every non-OK answer throws.
    if (!response.ok) {
      throw new DomainError('UPSTREAM_FAILED', 'Paymob would not refund that payment.', {
        provider: this.name,
        status: response.status,
        detail: await response.text().catch(() => ''),
        reference: request.reference,
      });
    }

    const payload: unknown = await response.json();
    // `transactionsIn` rather than a reader of its own: a refund answers with a **transaction**,
    // and Paymob wraps one under `obj` as often as it sends it bare.
    const [transaction] = transactionsIn(payload);

    if (transaction === undefined) {
      throw new DomainError('UPSTREAM_FAILED', 'Paymob answered the refund with no transaction.', {
        provider: this.name,
        reference: request.reference,
      });
    }

    // `eventFrom` is reused, so a refund's event is shaped exactly like a payment's and
    // `ApplyPaymentEventCommand` needs no second code path to read it. The reference it is given
    // is **ours for the refund**, because that is the `Payment` row this settles — Paymob's own
    // `merchant_order_id` on a refund names the order being given back.
    return { event: this.eventFrom(transaction, request.reference), raw: payload };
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

    return this.eventFrom(transaction, reference);
  }

  /**
   * One Paymob transaction, read into the shape the rest of the product speaks.
   *
   * Shared by the callback and the inquiry on purpose: they are the same transaction seen from
   * two directions, and **`providerEventId` must come out the same from both**. That is what
   * makes a late callback about a transaction an inquiry has already settled collide on
   * `payment_events.provider_event_id` and be ignored, instead of arriving as a second event
   * that contradicts the first.
   */
  private eventFrom(transaction: Record<string, unknown>, reference: string): GatewayEvent {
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

/**
 * Every transaction object in an answer, whatever Paymob wrapped it in.
 *
 * Four shapes are accepted because the inquiry's response is not published and the callback's
 * own body nests its transaction under `obj`: the object itself, `{ obj: … }`, a bare array, and
 * `{ results: […] }`, which is how their list endpoints page. Anything else yields nothing, and
 * the caller turns that into a refusal rather than a verdict.
 */
function transactionsIn(payload: unknown): Record<string, unknown>[] {
  const isTransaction = (value: unknown): value is Record<string, unknown> =>
    typeof value === 'object' && value !== null && 'id' in value;

  if (Array.isArray(payload)) return payload.filter(isTransaction);
  if (!isObject(payload)) return [];

  if (isTransaction(payload['obj'])) return [payload['obj']];
  if (Array.isArray(payload['results'])) return payload['results'].filter(isTransaction);

  return isTransaction(payload) ? [payload] : [];
}

const isObject = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null;
