import { createHash } from 'node:crypto';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import { startApi, type Browser, type TestApi } from '../setup/test-app.js';

/**
 * `TP-93` — `D19`'s two rate limits, over a real socket against a real table.
 *
 * This is the test `TP-48`'s third acceptance criterion has been waiting for since PR #35: *"given
 * five wrong attempts, then further attempts are rate-limited."* It shipped unmet, with an
 * `it.todo` in `customer-sign-in.int-spec.ts` naming this issue, because guessing a limiter would
 * have put the decision in a sign-in controller.
 *
 * Both halves are here and they are different mechanisms, which is the thing worth seeing in one
 * file:
 *
 *   per address  a PostgreSQL table, right however many instances run
 *   per IP       `@nestjs/throttler` in this process, standing in for Cloudflare
 *
 * The per-IP block starts **its own application** with a small limit. The suite's own config
 * raises that limit to 1000 for every other file, because every request in it comes from
 * 127.0.0.1 and `D19`'s five-per-IP would otherwise refuse the sixth sign-in of the whole run.
 */

const REGISTER = '/api/v1/client/auth/register';
const SIGN_IN = '/api/v1/client/auth/sign-in';
const SIGN_OUT = '/api/v1/client/auth/sign-out';

const PASSWORD = 'the nile is long';
const WRONG = 'the nile is short';

/** `D19`: five failures in fifteen minutes. */
const MAX_FAILURES = 5;

const run = Date.now().toString(36);
const addressFor = (name: string): string => `tp93.${name}.${run}@example.invalid`;

/** The address as `sign_in_attempts` holds it, so the cleanup can find its own rows. */
const fingerprintOf = (email: string): string => createHash('sha256').update(email).digest('hex');

/** Every address this file has typed into the form, existing or not. */
const addressesUsed = new Set<string>();

function signIn(
  api: TestApi,
  email: string,
  password: string,
): Promise<{ status: number; body: Record<string, unknown>; headers: Headers }> {
  addressesUsed.add(email.trim().toLowerCase());

  return api.browser().call<Record<string, unknown>>(SIGN_IN, {
    method: 'POST',
    body: JSON.stringify({ email, password }),
  });
}

/** An account that exists, created the way a real one is, then signed out. */
async function accountFor(api: TestApi, name: string): Promise<string> {
  const email = addressFor(name);
  const browser: Browser = api.browser();
  const created = await browser.call(REGISTER, {
    method: 'POST',
    body: JSON.stringify({ email, password: PASSWORD, firstName: 'Nour', lastName: 'Hassan' }),
  });
  expect(created.status).toBe(201);
  expect((await browser.call(SIGN_OUT, { method: 'POST' })).status).toBe(204);

  addressesUsed.add(email);
  return email;
}

async function cleanUp(api: TestApi): Promise<void> {
  await api.prisma.signInAttempt.deleteMany({
    where: { emailHash: { in: [...addressesUsed].map(fingerprintOf) } },
  });
  await api.prisma.customer.deleteMany({
    where: { email: { endsWith: `${run}@example.invalid` } },
  });
}

describe('TP-93: five wrong passwords lock the address (D19)', () => {
  let api: TestApi;

  beforeAll(async () => {
    api = await startApi();
  });

  afterAll(async () => {
    await cleanUp(api);
    await api.close();
  });

  it('refuses the sixth attempt, and the five before it with SIGN_IN_INVALID', async () => {
    const email = await accountFor(api, 'locked');

    for (let attempt = 1; attempt <= MAX_FAILURES; attempt += 1) {
      const refusal = await signIn(api, email, WRONG);

      expect(refusal.status, `attempt ${String(attempt)} should still be a plain refusal`).toBe(401);
      expect(refusal.body['code']).toBe('SIGN_IN_INVALID');
    }

    const locked = await signIn(api, email, WRONG);

    expect(locked.status).toBe(429);
    expect(locked.body['code']).toBe('RATE_LIMITED');
  });

  it('says how long to wait, in the header and in the body', async () => {
    const email = await accountFor(api, 'retry-after');
    for (let attempt = 0; attempt < MAX_FAILURES; attempt += 1) await signIn(api, email, WRONG);

    const locked = await signIn(api, email, WRONG);
    const header = Number(locked.headers.get('retry-after'));

    // `D19` asks for the number because a form told only "too many" can say nothing better than
    // "try again later", and a customer who waits thirty seconds and is refused again reads that
    // as broken rather than locked.
    expect(header).toBeGreaterThan(0);
    expect(header).toBeLessThanOrEqual(15 * 60);
    expect((locked.body['details'] as Record<string, unknown>)['retryAfterSeconds']).toBe(header);
  });

  it('refuses the right password too, once the address is locked', async () => {
    const email = await accountFor(api, 'right-password-locked');
    for (let attempt = 0; attempt < MAX_FAILURES; attempt += 1) await signIn(api, email, WRONG);

    // The point of a lock: it is the address that is refused, not the password. Letting the
    // right one through would make the limit an inconvenience rather than a defence.
    const locked = await signIn(api, email, PASSWORD);

    expect(locked.status).toBe(429);
    expect(locked.body['code']).toBe('RATE_LIMITED');
  });

  it('clears the count the moment somebody gets in', async () => {
    const email = await accountFor(api, 'cleared');
    for (let attempt = 0; attempt < MAX_FAILURES - 1; attempt += 1) await signIn(api, email, WRONG);

    // Four mistakes and then the right password. `D19`: "the counter is cleared the moment a
    // sign-in succeeds", so what follows must start from zero rather than from four.
    expect((await signIn(api, email, PASSWORD)).status).toBe(200);
    expect(await api.prisma.signInAttempt.count({ where: { emailHash: fingerprintOf(email) } })).toBe(0);

    for (let attempt = 1; attempt <= MAX_FAILURES; attempt += 1) {
      expect((await signIn(api, email, WRONG)).status, `attempt ${String(attempt)}`).toBe(401);
    }
  });

  it('counts an address with no account exactly like one with', async () => {
    // The 429 must not become the answer to "does this address have an account here" — the
    // question `SIGN_IN_INVALID` and the equal-time refusal exist to refuse. An address that is
    // counted only when it is real would answer it in one extra request.
    const nobody = addressFor('no-such-account');

    for (let attempt = 1; attempt <= MAX_FAILURES; attempt += 1) {
      expect((await signIn(api, nobody, WRONG)).status, `attempt ${String(attempt)}`).toBe(401);
    }

    expect((await signIn(api, nobody, WRONG)).status).toBe(429);
  });

  it('counts one address and not another', async () => {
    const locked = await accountFor(api, 'one-of-two');
    const untouched = await accountFor(api, 'two-of-two');

    for (let attempt = 0; attempt <= MAX_FAILURES; attempt += 1) await signIn(api, locked, WRONG);
    expect((await signIn(api, locked, WRONG)).status).toBe(429);

    // A limit that locked everybody when one person got it wrong would be a denial of service
    // anyone could start.
    expect((await signIn(api, untouched, PASSWORD)).status).toBe(200);
  });

  it('counts the address however it is spelled', async () => {
    const email = await accountFor(api, 'spelling');

    // The account is held under one spelling (`normalizeEmail`), and so is its count — otherwise
    // five attempts become five hundred by changing the case of a letter each time.
    for (let attempt = 0; attempt < MAX_FAILURES; attempt += 1) {
      const spelled = attempt % 2 === 0 ? email.toUpperCase() : email;
      expect((await signIn(api, spelled, WRONG)).status, `attempt ${String(attempt)}`).toBe(401);
    }

    expect((await signIn(api, email, WRONG)).status).toBe(429);
  });

  it('does not count a request the schema refused, because no password was checked', async () => {
    // A padded address is a 422 from `ZodValidationPipe`, before `SignInCommand` runs at all —
    // the first version of the test above sent `'  email '` on alternate attempts and reached
    // only three of five. Nothing is bypassed by it: a 422 never looked at a password.
    const email = await accountFor(api, 'padded');

    for (let attempt = 0; attempt <= MAX_FAILURES + 2; attempt += 1) {
      expect((await signIn(api, `  ${email} `, WRONG)).status).toBe(422);
    }

    expect(await api.prisma.signInAttempt.count({ where: { emailHash: fingerprintOf(email) } })).toBe(0);
  });

  it('writes a hash and never the address itself', async () => {
    const email = await accountFor(api, 'hashed');
    await signIn(api, email, WRONG);

    const rows = await api.prisma.signInAttempt.findMany({
      where: { emailHash: fingerprintOf(email) },
      select: { emailHash: true },
    });

    // Anybody can type any address into this form, so a plain column would collect the addresses
    // of people with no account here — personal data under Law 151 of 2020 that nothing gives us
    // a basis to keep.
    expect(rows).toHaveLength(1);
    expect(rows[0]?.emailHash).not.toContain('@');
    expect(rows[0]?.emailHash).toHaveLength(64);
  });
});

describe('TP-93: the per-IP layer, which stands in for Cloudflare (D19)', () => {
  let api: TestApi;
  const perIpLimit = 3;

  beforeAll(async () => {
    // Set before the application is built: `ConfigService` reads the environment once, in its
    // constructor. The suite's config raises this to 1000 for every other file.
    process.env['RATE_LIMIT_IP_MAX'] = String(perIpLimit);
    api = await startApi();
  });

  afterAll(async () => {
    await cleanUp(api);
    await api.close();
    delete process.env['RATE_LIMIT_IP_MAX'];
  });

  it('refuses by address even when every attempt is for a different one', async () => {
    // The two limits answer different attacks, and this is the one the table cannot see: one
    // password tried against many addresses never reaches five failures for any of them.
    for (let attempt = 1; attempt <= perIpLimit; attempt += 1) {
      const refusal = await signIn(api, addressFor(`spray-${String(attempt)}`), WRONG);
      expect(refusal.status, `attempt ${String(attempt)}`).toBe(401);
    }

    const blocked = await signIn(api, addressFor('spray-last'), WRONG);

    expect(blocked.status).toBe(429);
    expect(blocked.body['code']).toBe('RATE_LIMITED');
  });

  it('refuses in this API’s own words, with Retry-After', async () => {
    // `ThrottlerGuard` throws `ThrottlerException`, which would arrive as a bare 429 with the
    // message "ThrottlerException: Too many requests" and no `Retry-After` at all.
    const blocked = await signIn(api, addressFor('words'), WRONG);

    expect(blocked.status).toBe(429);
    expect(blocked.body['code']).toBe('RATE_LIMITED');
    expect(blocked.body['title']).not.toContain('ThrottlerException');
    expect(Number(blocked.headers.get('retry-after'))).toBeGreaterThan(0);
    expect(blocked.body).toHaveProperty('requestId');
  });
});
