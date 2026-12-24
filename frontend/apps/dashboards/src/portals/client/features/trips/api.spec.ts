import { afterEach, beforeEach, describe, expect, it } from 'vitest';

import { signInPathFor } from '@/platform/routing/return-to';

import { loadTrip } from './api';
import { tripPath } from './paths';

/**
 * What the trip loader does with each answer the API can give (`TP-49`).
 *
 * `fetch` is replaced, and the replies it gives are **real ones** — the status and the problem
 * document this API actually sends, so `apiFetch` builds the same `ApiError` it builds in a
 * browser. That is the whole condition `CLAUDE.md` puts on a double: it has to be wrong in the
 * places the real thing is. The server's half is proved by `open-my-trip.int-spec.ts`, against a
 * real database; this is the branch the page takes with each.
 */

const REF = 'TP-EG11-3201';
const original = globalThis.fetch;

function answers(status: number, body: unknown): void {
  globalThis.fetch = () =>
    Promise.resolve(
      new Response(JSON.stringify(body), {
        status,
        headers: { 'content-type': 'application/problem+json' },
      }),
    );
}

function problem(code: string, status: number) {
  return { code, status, title: 'No such trip.', requestId: 'req-1' };
}

const request = (ref: string) => new Request(`https://app.tourpass.test${tripPath(ref)}`);

beforeEach(() => {
  globalThis.fetch = original;
});

afterEach(() => {
  globalThis.fetch = original;
});

describe('TP-49 loading a trip', () => {
  it('TP-49 returns the trip the API answered with', async () => {
    answers(200, { ref: REF, totalMinor: 19_000 });

    const trip = await loadTrip({ params: { ref: REF }, request: request(REF) });

    expect(trip).toMatchObject({ ref: REF });
  });

  it.each([
    ['a reference that is not this account’s', 404, 'NOT_FOUND'],
    ['a reference that is not shaped like one', 422, 'VALIDATION_FAILED'],
  ])('TP-49 shows one sentence for %s', async (_what, status, code) => {
    answers(status, problem(code, status));

    const trip = await loadTrip({ params: { ref: REF }, request: request(REF) });

    // Both are `null`, and the page says *we have no trip with that reference* for either. Telling
    // them apart is the only thing that would make this page a way of checking whether a reference
    // exists — which is why the API answers 404 rather than 403 in the first place.
    expect(trip).toBeNull();
  });

  it('TP-49 sends a signed-out visitor to the form, remembering this trip', async () => {
    answers(401, problem('UNAUTHENTICATED', 401));

    const redirect = (await loadTrip({ params: { ref: REF }, request: request(REF) }).catch(
      (thrown: unknown) => thrown,
    )) as Response;

    // `throw redirect(...)` is react-router's own protocol for returning early, so the Response is
    // the answer and not a failure. The session can run out between the guard and this call.
    expect(redirect.status).toBe(302);
    // Asserted through `signInPathFor`, not against a query string written out here: how the
    // destination is spelled belongs to `return-to.ts` and has its own spec. What this test is
    // about is that the remembered destination is **this trip**.
    expect(redirect.headers.get('location')).toBe(signInPathFor({ pathname: tripPath(REF), search: '' }));
  });

  it('TP-49 lets anything else through, rather than showing an empty trip', async () => {
    answers(500, problem('INTERNAL', 500));

    await expect(loadTrip({ params: { ref: REF }, request: request(REF) })).rejects.toMatchObject({
      code: 'INTERNAL',
    });
  });
});
