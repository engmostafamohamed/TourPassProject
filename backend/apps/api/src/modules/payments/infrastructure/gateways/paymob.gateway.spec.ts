import { afterEach, describe, expect, it, vi } from 'vitest';

import type { ConfigService } from '../../../../platform/config/index.js';
import type { PaymentIntentRequest } from '../../application/ports.js';
import { paymobHmac } from './paymob-hmac.js';
import { PaymobGateway } from './paymob.gateway.js';

/**
 * The Paymob adapter (`TP-100`).
 *
 * **These tests check what we send and what we do with what comes back. They do not check that
 * Paymob agrees**, because there are no credentials — `D27` has produced no company, so `D18`
 * has produced no merchant account. The request shape is from Paymob's own Postman collection
 * and their Create Intention page; the first sandbox call is what confirms it.
 *
 * So the value here is narrow and worth being clear about: it pins the things a careless edit
 * would break silently — the `Token` prefix rather than `Bearer`, minor units going out
 * unconverted, the reference travelling as `special_reference`, and **a callback that does not
 * verify being refused**.
 */

const HMAC_SECRET = 'a-merchant-hmac-secret-for-tests';

const config = {
  paymobBaseUrl: 'https://accept.paymob.com',
  paymobSecretKey: 'sk_test_secret',
  paymobPublicKey: 'pk_test_public',
  paymobHmacSecret: HMAC_SECRET,
  paymobIntegrationIds: [1256, 1257],
} as unknown as ConfigService;

const request: PaymentIntentRequest = {
  reference: 'TP-EG11-3201',
  amount: { amountMinor: 189_500, currency: 'USD' },
  payer: {
    firstName: 'Sarah',
    lastName: 'Whitfield',
    email: 'sarah@example.invalid',
    phone: '+201001234567',
  },
  lines: [{ name: 'Luxor and Aswan, five days', amountMinor: 189_500, quantity: 1 }],
  notificationUrl: 'https://api.tourpass.com/api/v1/webhooks/paymob',
  returnUrl: 'https://tourpass.com/book/luxaswan5/payment-return',
};

/** What Paymob answers a create-intention with, as their collection documents it. */
const intention = {
  id: 'pi_test_abc123',
  client_secret: 'csk_test_xyz789',
  intention_order_id: 2_346,
  status: 'intended',
};

function stubFetch(response: { ok: boolean; status?: number; body: unknown }) {
  const spy = vi.fn().mockResolvedValue({
    ok: response.ok,
    status: response.status ?? (response.ok ? 201 : 400),
    json: () => Promise.resolve(response.body),
    text: () => Promise.resolve(JSON.stringify(response.body)),
  });

  vi.stubGlobal('fetch', spy);

  return spy;
}

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('creating an intention', () => {
  it('TP-100 posts to /v1/intention/ with the secret key as a Token', async () => {
    const fetchSpy = stubFetch({ ok: true, body: intention });

    await new PaymobGateway(config).createIntent(request);

    const [url, init] = fetchSpy.mock.calls[0] as [string, RequestInit];
    expect(url).toBe('https://accept.paymob.com/v1/intention/');
    expect(init.method).toBe('POST');
    // `Token`, not `Bearer`. Their word, and the sort of thing a tidy-up would "correct".
    expect((init.headers as Record<string, string>)['authorization']).toBe('Token sk_test_secret');
  });

  it('TP-100 sends the amount in minor units, unconverted', async () => {
    const fetchSpy = stubFetch({ ok: true, body: intention });

    await new PaymobGateway(config).createIntent(request);

    const body = JSON.parse((fetchSpy.mock.calls[0] as [string, RequestInit])[1].body as string) as {
      amount: number;
      currency: string;
    };

    // Paymob wants cents and the product holds minor units, so nothing is converted — which is
    // the reason the product holds them (`CLAUDE.md`). A division here would be the bug.
    expect(body.amount).toBe(189_500);
    expect(body.currency).toBe('USD');
  });

  it('TP-100 sends our reference where the callback will give it back', async () => {
    const fetchSpy = stubFetch({ ok: true, body: intention });

    await new PaymobGateway(config).createIntent(request);

    const body = JSON.parse((fetchSpy.mock.calls[0] as [string, RequestInit])[1].body as string) as {
      special_reference: string;
      notification_url: string;
    };

    // `special_reference` comes back as `order.merchant_order_id`. It is the only thread
    // between a callback and a booking that does not depend on trusting Paymob's own ids.
    expect(body.special_reference).toBe('TP-EG11-3201');
    expect(body.notification_url).toBe(request.notificationUrl);
  });

  it('TP-100 sends the billing fields Paymob refuses an intention without', async () => {
    const fetchSpy = stubFetch({ ok: true, body: intention });

    await new PaymobGateway(config).createIntent(request);

    const body = JSON.parse((fetchSpy.mock.calls[0] as [string, RequestInit])[1].body as string) as {
      billing_data: Record<string, string>;
      payment_methods: number[];
      items: { name: string; amount: number }[];
    };

    expect(body.billing_data).toEqual({
      first_name: 'Sarah',
      last_name: 'Whitfield',
      email: 'sarah@example.invalid',
      phone_number: '+201001234567',
    });
    expect(body.payment_methods).toEqual([1256, 1257]);
    // Their rule: when items are sent, they must add up to `amount`.
    expect(body.items.reduce((sum, item) => sum + item.amount, 0)).toBe(189_500);
  });

  it('TP-100 builds the checkout URL from the public key and the client secret', async () => {
    stubFetch({ ok: true, body: intention });

    const intent = await new PaymobGateway(config).createIntent(request);

    expect(intent.providerRef).toBe('pi_test_abc123');
    expect(intent.checkoutUrl).toBe(
      'https://accept.paymob.com/unifiedcheckout/?publicKey=pk_test_public&clientSecret=csk_test_xyz789',
    );
  });

  it('TP-100 reports a refusal as upstream, not as our own fault', async () => {
    stubFetch({ ok: false, status: 404, body: { detail: 'Integration ID does not exist' } });

    await expect(new PaymobGateway(config).createIntent(request)).rejects.toMatchObject({
      code: 'UPSTREAM_FAILED',
    });
  });

  it('TP-100 refuses an answer with no client secret rather than returning a broken URL', async () => {
    stubFetch({ ok: true, body: { id: 'pi_test_abc123' } });

    await expect(new PaymobGateway(config).createIntent(request)).rejects.toMatchObject({
      code: 'UPSTREAM_FAILED',
    });
  });
});

/** One real Paymob transaction, shared by the callback tests and the inquiry tests below. */
const transaction = (over: Record<string, unknown> = {}): Record<string, unknown> => ({
  id: 192_036_465,
  pending: false,
  amount_cents: 189_500,
  success: true,
  is_auth: false,
  is_capture: false,
  is_standalone_payment: true,
  is_voided: false,
  is_refunded: false,
  is_3d_secure: true,
  integration_id: 1_256,
  has_parent_transaction: false,
  error_occured: false,
  owner: 234,
  created_at: '2026-12-18T11:33:44.592345',
  currency: 'USD',
  order: { id: 2_346, merchant_order_id: 'TP-EG11-3201' },
  source_data: { pan: '2346', sub_type: 'MasterCard', type: 'card' },
  data: { message: 'Approved' },
  ...over,
});

describe('reading a callback', () => {
  const signed = (over: Record<string, unknown> = {}) => {
    const obj = transaction(over);

    return {
      rawBody: JSON.stringify({ type: 'TRANSACTION', obj }),
      query: { hmac: paymobHmac(obj, HMAC_SECRET) },
    };
  };

  it('TP-100 reads a verified callback into an event', () => {
    const event = new PaymobGateway(config).verifyAndParse(signed());

    expect(event).toMatchObject({
      reference: 'TP-EG11-3201',
      outcome: 'succeeded',
      failureReason: null,
      amount: { amountMinor: 189_500, currency: 'USD' },
    });
  });

  it('TP-100 reads a declined one, with the reason', () => {
    const event = new PaymobGateway(config).verifyAndParse(
      signed({ success: false, data: { message: 'Insufficient funds' } }),
    );

    expect(event.outcome).toBe('failed');
    expect(event.failureReason).toBe('Insufficient funds');
  });

  it('TP-100 refuses a callback with no signature', () => {
    const callback = signed();

    expect(() =>
      new PaymobGateway(config).verifyAndParse({ rawBody: callback.rawBody, query: {} }),
    ).toMatchObject(expect.anything());
    expect(() =>
      new PaymobGateway(config).verifyAndParse({ rawBody: callback.rawBody, query: {} }),
    ).toThrow();
  });

  it('TP-100 refuses one whose amount was raised after signing', () => {
    // The attack: a real callback replayed with more money in it, or `success` flipped.
    const callback = signed();
    const tampered = JSON.stringify({ type: 'TRANSACTION', obj: transaction({ amount_cents: 1 }) });

    expect(() =>
      new PaymobGateway(config).verifyAndParse({ rawBody: tampered, query: callback.query }),
    ).toThrow();
  });

  it('TP-100 accepts the signature in the body as well as the query string', () => {
    // Paymob's one sentence about this says "query parameter"; one of the two SDKs reads it
    // from the body. Refusing a real callback over that disagreement is the costlier mistake,
    // and it is verified either way.
    const obj = transaction();
    const withHmac = { ...obj, hmac: paymobHmac(obj, HMAC_SECRET) };

    expect(
      new PaymobGateway(config).verifyAndParse({
        rawBody: JSON.stringify({ type: 'TRANSACTION', obj: withHmac }),
        query: {},
      }).reference,
    ).toBe('TP-EG11-3201');
  });

  it('TP-100 refuses a verified callback that carries no reference of ours', () => {
    expect(() => new PaymobGateway(config).verifyAndParse(signed({ order: { id: 2_346 } }))).toThrow();
  });
});

describe('asking what became of a payment', () => {
  /** The same transaction the callback carries, which is the point of the last test here. */
  const paid = (over: Record<string, unknown> = {}): Record<string, unknown> => ({
    id: 192_036_465,
    success: true,
    pending: false,
    amount_cents: 189_500,
    currency: 'USD',
    order: { id: 2_346, merchant_order_id: 'TP-EG11-3201' },
    data: { message: 'Approved' },
    ...over,
  });

  it('TP-76 asks by our own reference, because the provider ids are what we are missing', async () => {
    const fetchSpy = stubFetch({ ok: true, status: 200, body: { obj: paid() } });

    await new PaymobGateway(config).findPayment('TP-EG11-3201');

    const [url, init] = fetchSpy.mock.calls[0] as [string, RequestInit];
    expect(url).toBe('https://accept.paymob.com/api/ecommerce/orders/transaction_inquiry');
    expect(init.method).toBe('POST');
    expect((init.headers as Record<string, string>)['authorization']).toBe('Token sk_test_secret');
    expect(JSON.parse(init.body as string)).toEqual({ merchant_order_id: 'TP-EG11-3201' });
  });

  it('TP-76 reads a transaction that succeeded', async () => {
    stubFetch({ ok: true, status: 200, body: { obj: paid() } });

    const record = await new PaymobGateway(config).findPayment('TP-EG11-3201');

    expect(record?.event).toMatchObject({
      reference: 'TP-EG11-3201',
      outcome: 'succeeded',
      amount: { amountMinor: 189_500, currency: 'USD' },
    });
  });

  it('TP-76 keeps the provider answer as the evidence for a confirmation nobody saw', async () => {
    const body = { obj: paid() };
    stubFetch({ ok: true, status: 200, body });

    expect((await new PaymobGateway(config).findPayment('TP-EG11-3201'))?.raw).toEqual(body);
  });

  it('TP-76 answers nothing at all for an order the provider has never heard of', async () => {
    stubFetch({ ok: false, status: 404, body: { detail: 'Not found.' } });

    expect(await new PaymobGateway(config).findPayment('TP-EG11-9999')).toBeNull();
  });

  it('TP-76 refuses to guess when the provider will not answer', async () => {
    // The distinction the whole method exists for: "nobody paid" and "I could not find out" are
    // different answers, and only one of them may cancel a booking.
    stubFetch({ ok: false, status: 503, body: { detail: 'Service unavailable' } });

    await expect(new PaymobGateway(config).findPayment('TP-EG11-3201')).rejects.toThrow(/would not say/i);
  });

  it('TP-76 refuses an answer with no transaction in it', async () => {
    stubFetch({ ok: true, status: 200, body: { message: 'ok' } });

    await expect(new PaymobGateway(config).findPayment('TP-EG11-3201')).rejects.toThrow();
  });

  it('TP-76 refuses an answer about somebody else', async () => {
    stubFetch({
      ok: true,
      status: 200,
      body: { obj: paid({ order: { id: 9, merchant_order_id: 'TP-OTHER-0001' } }) },
    });

    await expect(new PaymobGateway(config).findPayment('TP-EG11-3201')).rejects.toThrow(
      /different reference/i,
    );
  });

  it('TP-76 takes the success when an order carries a refusal and then a payment', async () => {
    // Paymob says an order may have more than one transaction. A card declined and then
    // retried must not read as "unpaid", or the retry loses its seat.
    stubFetch({
      ok: true,
      status: 200,
      body: [paid({ id: 1, success: false, data: { message: 'Declined' } }), paid({ id: 2 })],
    });

    expect((await new PaymobGateway(config).findPayment('TP-EG11-3201'))?.event).toMatchObject({
      providerEventId: '2',
      outcome: 'succeeded',
    });
  });

  it('TP-76 reads a refusal as a refusal when that is all there is', async () => {
    stubFetch({
      ok: true,
      status: 200,
      body: { results: [paid({ success: false, data: { message: 'Insufficient funds' } })] },
    });

    expect((await new PaymobGateway(config).findPayment('TP-EG11-3201'))?.event).toMatchObject({
      outcome: 'failed',
      failureReason: 'Insufficient funds',
    });
  });

  it('TP-76 gives a transaction the same event id whether it was told or asked', async () => {
    // The property the two paths depend on. `payment_events.provider_event_id` is unique, so
    // equal ids mean a late callback about a payment an inquiry already settled is a repeat
    // rather than a second, contradictory event.
    const obj = transaction();
    stubFetch({ ok: true, status: 200, body: { obj } });

    const asked = await new PaymobGateway(config).findPayment('TP-EG11-3201');
    const told = new PaymobGateway(config).verifyAndParse({
      rawBody: JSON.stringify({ type: 'TRANSACTION', obj }),
      query: { hmac: paymobHmac(obj, HMAC_SECRET) },
    });

    expect(asked?.event.providerEventId).toBe(told.providerEventId);
  });
});

describe('giving money back', () => {
  /** What a refund answers with: a transaction of its own, with its own id. */
  const refunded = (over: Record<string, unknown> = {}): Record<string, unknown> => ({
    id: 192_036_988,
    success: true,
    pending: false,
    is_refund: true,
    amount_cents: 50_000,
    currency: 'USD',
    order: { id: 2_346, merchant_order_id: 'TP-EG11-3201' },
    data: { message: 'Approved' },
    ...over,
  });

  const refund = {
    reference: 'TP-EG11-3201-R1',
    providerRef: '192036465',
    amount: { amountMinor: 50_000, currency: 'USD' },
  };

  it('TP-52 asks by the provider transaction, because Paymob refunds a transaction and not an order', async () => {
    const fetchSpy = stubFetch({ ok: true, status: 200, body: { obj: refunded() } });

    await new PaymobGateway(config).refund(refund);

    const [url, init] = fetchSpy.mock.calls[0] as [string, RequestInit];
    expect(url).toBe('https://accept.paymob.com/api/acceptance/void_refund/refund');
    expect(init.method).toBe('POST');
    expect((init.headers as Record<string, string>)['authorization']).toBe('Token sk_test_secret');
    expect(JSON.parse(init.body as string)).toEqual({
      transaction_id: '192036465',
      amount_cents: 50_000,
    });
  });

  it('TP-52 answers under our own reference for the refund, not the payment it came out of', async () => {
    stubFetch({ ok: true, status: 200, body: { obj: refunded() } });

    const record = await new PaymobGateway(config).refund(refund);

    // The event settles **the refund's** `Payment` row. Answering under `TP-EG11-3201` would send
    // it to the row being given back, which is already succeeded.
    expect(record.event.reference).toBe('TP-EG11-3201-R1');
    expect(record.event.outcome).toBe('succeeded');
    expect(record.event.providerEventId).toBe('192036988');
    expect(record.event.providerRef).toBe('192036988');
  });

  it('TP-52 keeps the provider answer, because no signature was checked', async () => {
    stubFetch({ ok: true, status: 200, body: { obj: refunded() } });

    const record = await new PaymobGateway(config).refund(refund);

    expect(record.raw).toEqual({ obj: refunded() });
  });

  it('TP-52 reads a refund the provider would not make as a failure, not as a success', async () => {
    stubFetch({
      ok: true,
      status: 200,
      body: { obj: refunded({ success: false, data: { message: 'Refund window closed' } }) },
    });

    const record = await new PaymobGateway(config).refund(refund);

    expect(record.event.outcome).toBe('failed');
    expect(record.event.failureReason).toBe('Refund window closed');
  });

  it('TP-52 refuses to call a refund done when the provider would not answer', async () => {
    stubFetch({ ok: false, status: 502, body: { detail: 'Bad gateway' } });

    await expect(new PaymobGateway(config).refund(refund)).rejects.toThrow(/would not refund that payment/);
  });

  it('TP-52 refuses an answer with no transaction in it rather than reporting a refund', async () => {
    stubFetch({ ok: true, status: 200, body: { detail: 'accepted' } });

    await expect(new PaymobGateway(config).refund(refund)).rejects.toThrow(/no transaction/);
  });
});
