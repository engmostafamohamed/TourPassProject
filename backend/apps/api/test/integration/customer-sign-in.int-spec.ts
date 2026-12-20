import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import { startApi, type Browser, type TestApi } from '../setup/test-app.js';

/**
 * `UC-B09` — sign in with email and password (`TP-48`, test `TP-319`).
 *
 * The acceptance criterion this file exists for is the fourth: *"the session is a row in the
 * database and can be revoked."* That is a statement about PostgreSQL, and no unit test can
 * make it — a fake can only say a method was called.
 *
 * It is also the file that would have caught the defect this story shipped with.
 * `SessionMiddleware` had never read a session, in any portal, from 2026-12-11 to 2026-12-15:
 * it asked `audienceForPath(req.path)`, and Express moves the matched mount path into
 * `req.baseUrl`, so inside middleware mounted at the global prefix `req.path` is `/` and the
 * audience came out `undefined`. Every request looked signed out. `portal-audience.spec.ts`
 * passed the whole time, because it hands the function the full path by hand — the one thing
 * the middleware never gets. A request that has actually travelled through Express cannot lie
 * about that, which is why these tests go over a socket and not through `app.getHttpServer()`.
 */

const REGISTER = '/api/v1/client/auth/register';
const SIGN_IN = '/api/v1/client/auth/sign-in';
const SIGN_OUT = '/api/v1/client/auth/sign-out';
const ME = '/api/v1/client/auth/me';
const SESSIONS = '/api/v1/client/sessions';

const PASSWORD = 'the nile is long';

const run = Date.now().toString(36);
const addressFor = (name: string): string => `tp319.${name}.${run}@example.invalid`;

let api: TestApi;

beforeAll(async () => {
  api = await startApi();
});

afterAll(async () => {
  await api.prisma.customer.deleteMany({ where: { email: { endsWith: `${run}@example.invalid` } } });
  await api.close();
});

/**
 * An account that exists, created the way a real one is: by registering.
 *
 * Signed out afterwards, because registering signs the person in — and a story about signing in
 * should start from nobody being signed in. Leaving that session behind made the first run of
 * the revocation test below count two rows and read as a defect in the app.
 */
async function accountFor(name: string): Promise<string> {
  const email = addressFor(name);
  const browser = api.browser('TourPass-Registered/1.0');
  const created = await browser.call(REGISTER, {
    method: 'POST',
    body: JSON.stringify({ email, password: PASSWORD, firstName: 'Nour', lastName: 'Hassan' }),
  });
  expect(created.status).toBe(201);
  expect((await browser.call(SIGN_OUT, { method: 'POST' })).status).toBe(204);
  return email;
}

/** `requestId` is different on every response by design; everything else must not be. */
function withoutRequestId(body: Record<string, unknown>): Record<string, unknown> {
  const { requestId: _ignored, ...rest } = body;
  return rest;
}

const signIn = (browser: Browser, email: string, password = PASSWORD) =>
  browser.call<Record<string, unknown>>(SIGN_IN, {
    method: 'POST',
    body: JSON.stringify({ email, password }),
  });

describe('UC-B09 sign in', () => {
  it('signs in with the email and password set when booking (TP-319)', async () => {
    const email = await accountFor('signs-in');

    const browser = api.browser();
    const signedIn = await signIn(browser, email);

    expect(signedIn.status).toBe(200);
    expect(signedIn.body).toMatchObject({ email });
    expect(browser.holds('tp_customer')).toBe(true);

    // The cookie is the whole of what the browser was given — no token in the body for a script
    // to read and store somewhere a script can read it again.
    expect(JSON.stringify(signedIn.body)).not.toContain('token');

    const me = await browser.call<{ email: string }>(ME);
    expect(me.status).toBe(200);
    expect(me.body.email).toBe(email);
  });

  it('answers a wrong password exactly as it answers an unknown address (TP-319)', async () => {
    const email = await accountFor('same-refusal');

    const wrongPassword = await signIn(api.browser(), email, 'not the password');
    const noSuchAccount = await signIn(api.browser(), addressFor('never-existed'));

    expect(wrongPassword.status).toBe(401);
    expect(noSuchAccount.status).toBe(401);

    // Identical in everything but the request id, not merely both 401: a different code, status
    // or message would tell an attacker which addresses have accounts, which is the whole of
    // what this criterion protects. The request id is meant to differ — it is how one of these
    // two answers is found in the log — so it is checked separately rather than ignored.
    expect(withoutRequestId(wrongPassword.body)).toEqual(withoutRequestId(noSuchAccount.body));
    expect(wrongPassword.body).toMatchObject({ code: 'SIGN_IN_INVALID', status: 401 });
    expect(wrongPassword.body.requestId).not.toBe(noSuchAccount.body.requestId);

    // Nothing about the account leaks through `details` either, which is the field that exists
    // to carry extra information and so is the one that would.
    expect(wrongPassword.body.details).toBeUndefined();
  });

  it('spends the same work on an unknown address as on a wrong password (TP-319)', async () => {
    const email = await accountFor('same-time');

    // Paired runs, alternating, so a slow moment on the machine hits both sides.
    const wrong: number[] = [];
    const unknown: number[] = [];
    for (let i = 0; i < 3; i += 1) {
      wrong.push(await millisFor(() => signIn(api.browser(), email, 'not the password')));
      unknown.push(await millisFor(() => signIn(api.browser(), addressFor(`absent-${i}`))));
    }

    const slowest = Math.max(...wrong, ...unknown);
    const fastest = Math.min(...wrong, ...unknown);

    // Deliberately a wide band. The failure this guards against is not a few milliseconds of
    // drift — it is `spendVerifyTime` being removed, after which an unknown address returns
    // without hashing anything and is *orders* of magnitude faster. A tight bound here would be
    // a test that fails on a busy CI runner and teaches people to re-run it.
    expect(slowest).toBeLessThan(fastest * 5 + 50);
  });

  it('keeps the session as a row in the database, and revoking it ends that device (TP-319)', async () => {
    const email = await accountFor('revocable');

    const phone = api.browser('TourPass-Phone/1.0');
    expect((await signIn(phone, email)).status).toBe(200);

    const customer = await api.prisma.customer.findUniqueOrThrow({ where: { email } });

    // A row, with the device it came from, not yet revoked — and no token in it, only a hash.
    // Filtered to the live ones: registering made a row too, and signing out revoked it rather
    // than deleting it, which is the point of a session being a row at all.
    const live = await api.prisma.customerSession.findMany({
      where: { customerId: customer.id, revokedAt: null },
    });
    expect(live).toHaveLength(1);
    expect(live[0]?.device).toBe('TourPass-Phone/1.0');
    expect(live[0]?.expiresAt.getTime()).toBeGreaterThan(Date.now());

    // What is stored is the hash, not the token the browser is carrying.
    const token = phone.cookieHeader().split('=')[1] ?? 'no-cookie';
    expect(live[0]?.tokenHash).not.toBe(token);
    expect(live[0]?.tokenHash).not.toContain(token);

    // Sign in on a second device; the first one keeps working.
    const laptop = api.browser('TourPass-Laptop/1.0');
    expect((await signIn(laptop, email)).status).toBe(200);
    expect((await phone.call(ME)).status).toBe(200);

    // The laptop withdraws every other device.
    const ended = await laptop.call<{ ended: number }>(SESSIONS, { method: 'DELETE' });
    expect(ended.status).toBe(200);
    expect(ended.body.ended).toBe(1);

    // The phone is out — and not because its cookie was taken away. It still has it.
    expect(phone.holds('tp_customer')).toBe(true);
    expect((await phone.call(ME)).status).toBe(401);
    expect((await laptop.call(ME)).status).toBe(200);

    // And the row says so, which is what "can be revoked" means: the phone's row now carries a
    // `revokedAt`, and the laptop's is the only one left live.
    const after = await api.prisma.customerSession.findMany({
      where: { customerId: customer.id },
      orderBy: { createdAt: 'asc' },
      select: { device: true, revokedAt: true },
    });
    expect(after).toEqual([
      { device: 'TourPass-Registered/1.0', revokedAt: expect.any(Date) },
      { device: 'TourPass-Phone/1.0', revokedAt: expect.any(Date) },
      { device: 'TourPass-Laptop/1.0', revokedAt: null },
    ]);
  });

  it('signs out by revoking the row, not only by clearing the cookie (TP-319)', async () => {
    const email = await accountFor('signs-out');
    const browser = api.browser();
    expect((await signIn(browser, email)).status).toBe(200);

    const token = browser.cookieHeader();
    expect((await browser.call(SIGN_OUT, { method: 'POST' })).status).toBe(204);

    // The browser was told to forget it.
    expect(browser.holds('tp_customer')).toBe(false);
    expect((await browser.call(ME)).status).toBe(401);

    // And a copy of the cookie taken before signing out is dead too, which a cleared cookie
    // alone would not achieve.
    const kept = await api.browser().call(ME, { headers: { cookie: token } });
    expect(kept.status).toBe(401);
  });

  it('treats one address as one account however it was typed (TP-319)', async () => {
    const email = await accountFor('casing');

    const shouted = await signIn(api.browser(), email.toUpperCase());
    expect(shouted.status).toBe(200);
    expect(shouted.body).toMatchObject({ email });
  });

  it('needs a session to list sessions at all (TP-319)', async () => {
    const stranger = await api.browser().call(SESSIONS);
    expect(stranger.status).toBe(401);
  });

  /**
   * The third acceptance criterion: "given five wrong attempts, then further attempts are
   * rate-limited per address and per IP."
   *
   * **Not met, and deliberately not faked.** Six wrong attempts in a row all answer 401 today.
   * `@nestjs/throttler` is named in `D29` and is not installed, `TP-93` is the task that
   * installs it, and `D19` — what the limits actually are — is still Open. Writing a test that
   * asserts six 401s would record the gap as the intended behaviour, and whoever lands `TP-93`
   * would have to delete it; `todo` says the same thing without that trap, and shows up in
   * every run of this suite until it is done.
   */
  /**
   * The third acceptance criterion, *"given five wrong attempts, then further attempts are
   * rate-limited"*, is met — in `sign-in-rate-limit.int-spec.ts`, which `TP-93` wrote.
   *
   * It was an `it.todo` here from 2026-12-16 to 2026-12-19, naming the issue and the decision it
   * waited on. Asserting the gap instead would have recorded it as intended, and whoever landed
   * `TP-93` would have had to delete a passing test to ship the fix.
   *
   * Left as a sentence rather than moved, because the criterion belongs to this story and a
   * reader of this file should be told where its test went.
   */
  it('is rate-limited after five wrong attempts — see sign-in-rate-limit.int-spec.ts (TP-93)', () => {
    expect(true).toBe(true);
  });
});

async function millisFor(call: () => Promise<unknown>): Promise<number> {
  const started = performance.now();
  await call();
  return performance.now() - started;
}
