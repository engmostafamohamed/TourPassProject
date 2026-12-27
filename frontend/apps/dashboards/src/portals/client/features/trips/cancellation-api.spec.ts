import { afterEach, beforeEach, describe, expect, it } from 'vitest';

import { signInPathFor } from '@/platform/routing/return-to';

import { cancelTrip, loadCancellation } from './api';
import { tripCancelPath } from './paths';

/**
 * What the cancellation loader does with each answer the API can give (`TP-52`).
 *
 * `fetch` is replaced and the replies it gives are **real ones** — the status and the problem
 * document this API actually sends, so `apiFetch` builds the same `ApiError` it builds in a
 * browser. The server's half is proved by `cancellation-refund.int-spec.ts` against a real
 * database; this is the branch the page takes with each.
 */

const REF = 'TP-LUXA-5231';
const original = globalThis.fetch;

let sent: { url: string; method: string } | null = null;

function answers(status: number, body: unknown): void {
  globalThis.fetch = (input: RequestInfo | URL, init?: RequestInit) => {
    sent = { url: String(input), method: init?.method ?? 'GET' };

    return Promise.resolve(
      new Response(JSON.stringify(body), {
        status,
        headers: { 'content-type': 'application/problem+json' },
      }),
    );
  };
}

function problem(code: string, status: number) {
  return { code, status, title: 'No such trip.', requestId: 'req-1' };
}

const request = (ref: string) => new Request(`https://app.tourpass.test${tripCancelPath(ref)}`);

beforeEach(() => {
  globalThis.fetch = original;
  sent = null;
});

afterEach(() => {
  globalThis.fetch = original;
});

describe('TP-52 loading what cancelling would do', () => {
  it('TP-52 returns the preview the API answered with', async () => {
    answers(200, { ref: REF, refundMinor: 27_600, reason: 'free_window', problem: null });

    const preview = await loadCancellation({ params: { ref: REF }, request: request(REF) });

    expect(preview).toMatchObject({ refundMinor: 27_600, reason: 'free_window' });
  });

  it('TP-52 keeps a trip that cannot be cancelled, rather than treating it as missing', async () => {
    // Criterion 4. A started trip is a 200 with `problem` set, because the page has to say *why*
    // cancelling is not offered — "we have no such trip" would be a different, and false, sentence.
    answers(200, { ref: REF, refundMinor: 0, reason: 'window_closed', problem: 'trip_started' });

    const preview = await loadCancellation({ params: { ref: REF }, request: request(REF) });

    expect(preview).toMatchObject({ problem: 'trip_started' });
  });

  it.each([
    ['a reference that is not this account’s', 404, 'NOT_FOUND'],
    ['a reference that is not shaped like one', 422, 'VALIDATION_FAILED'],
  ])('TP-52 shows one sentence for %s', async (_what, status, code) => {
    answers(status, problem(code, status));

    const preview = await loadCancellation({ params: { ref: REF }, request: request(REF) });

    // Both are `null`, and the page says *we have no trip with that reference* for either —
    // inherited from `D55`, and the reason the API answers 404 rather than 403. An invoice number
    // or a booking reference that could be confirmed to exist is a reference anybody can count.
    expect(preview).toBeNull();
  });

  it('TP-52 sends a signed-out visitor to the form, remembering this page', async () => {
    answers(401, problem('UNAUTHENTICATED', 401));

    const redirect = (await loadCancellation({
      params: { ref: REF },
      request: request(REF),
    }).catch((thrown: unknown) => thrown)) as Response;

    expect(redirect.status).toBe(302);
    expect(redirect.headers.get('location')).toBe(
      signInPathFor({ pathname: tripCancelPath(REF), search: '' }),
    );
  });

  it('TP-52 lets anything else through, rather than showing an empty page', async () => {
    answers(500, problem('INTERNAL', 500));

    await expect(loadCancellation({ params: { ref: REF }, request: request(REF) })).rejects.toMatchObject({
      code: 'INTERNAL',
    });
  });
});

describe('TP-52 confirming the cancellation', () => {
  it('TP-52 sends the reference and nothing else', async () => {
    answers(200, { ref: REF, status: 'cancelled', refundMinor: 27_600, reason: 'free_window' });

    const cancelled = await cancelTrip(REF);

    expect(cancelled).toMatchObject({ status: 'cancelled', refundMinor: 27_600 });
    // `D7` at its strongest: there is no body at all, so there is no amount here for the browser
    // to name and none for anybody to tamper with. What comes back is what the policy decided.
    expect(sent).toMatchObject({ method: 'POST' });
    expect(sent?.url).toContain(`/trips/${REF}/cancel`);
  });

  it('TP-52 lets a refusal through, so the page can say why', async () => {
    // The trip started, or somebody cancelled it in another tab. The page turns this into a
    // sentence; swallowing it would leave a confirm button that silently does nothing.
    answers(409, problem('BOOKING_STATE_INVALID', 409));

    await expect(cancelTrip(REF)).rejects.toMatchObject({ code: 'BOOKING_STATE_INVALID' });
  });
});
