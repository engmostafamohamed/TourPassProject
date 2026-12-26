import { afterEach, beforeEach, describe, expect, it } from 'vitest';

import { startBalancePayment } from './api';

/**
 * What `startBalancePayment` sends and what it gives back (`UC-B11`, `TP-50`).
 *
 * `fetch` is replaced, and the replies it gives are **real ones** — the status and the problem
 * document this API actually sends — so `apiFetch` builds the same `ApiError` it builds in a
 * browser. The server's half is proved by `pay-the-balance.int-spec.ts` against a real database;
 * this is what the button is handed.
 */

const REF = 'TP-EG11-3201';
const CHECKOUT = 'https://accept.paymob.test/unifiedcheckout/?publicKey=pk_test_x';
const original = globalThis.fetch;

let sent: { url: string; method?: string; body: string | null } | null = null;

function answers(status: number, body: unknown): void {
  globalThis.fetch = (input: RequestInfo | URL, init?: RequestInit) => {
    sent = {
      url: String(input),
      method: init?.method,
      body: typeof init?.body === 'string' ? init.body : null,
    };

    return Promise.resolve(
      new Response(JSON.stringify(body), {
        status,
        headers: { 'content-type': 'application/problem+json' },
      }),
    );
  };
}

beforeEach(() => {
  sent = null;
  globalThis.fetch = original;
});

afterEach(() => {
  globalThis.fetch = original;
});

describe('TP-50 starting a balance payment', () => {
  it('TP-50 answers with the provider page to go to', async () => {
    answers(201, { checkoutUrl: CHECKOUT, amountMinor: 120_000, currency: 'USD' });

    expect(await startBalancePayment(REF)).toBe(CHECKOUT);
  });

  it('TP-50 asks the trip it was given, and sends no amount with it', async () => {
    // `D7`/`D58`'s strongest form: there is nothing in this request but the reference. A body
    // appearing here later would be a figure the browser had started naming.
    answers(201, { checkoutUrl: CHECKOUT, amountMinor: 120_000, currency: 'USD' });

    await startBalancePayment(REF);

    expect(sent?.url).toContain(`/trips/${REF}/payments`);
    expect(sent?.method).toBe('POST');
    expect(sent?.body).toBeNull();
  });

  it('TP-50 lets a refusal through for the button to turn into a sentence', async () => {
    // 409 is a trip that owes nothing, or one no longer taking payments. The button says the
    // same thing for either, and the amount owed is already on the screen above it.
    answers(409, {
      code: 'BOOKING_STATE_INVALID',
      status: 409,
      title: 'That booking is paid in full.',
      requestId: 'req-1',
    });

    await expect(startBalancePayment(REF)).rejects.toMatchObject({ code: 'BOOKING_STATE_INVALID' });
  });

  it('TP-50 lets a signed-out answer through, so the router can act on it', async () => {
    // Not swallowed into "we could not start that payment": a session that ran out between the
    // page loading and the button being pressed is a sign-in, not a failure.
    answers(401, {
      code: 'UNAUTHENTICATED',
      status: 401,
      title: 'This needs you to be signed in.',
      requestId: 'req-1',
    });

    await expect(startBalancePayment(REF)).rejects.toMatchObject({ status: 401 });
  });
});
