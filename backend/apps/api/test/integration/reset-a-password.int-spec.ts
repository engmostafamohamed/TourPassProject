import { afterAll, afterEach, beforeAll, describe, expect, it } from 'vitest';

import {
  RESET_CODES_PER_WINDOW,
  RESET_CODE_MAX_ATTEMPTS,
  RESET_CODE_MINUTES,
} from '../../src/modules/customers/index.js';
import { ConfigService } from '../../src/platform/config/config.service.js';
import { startApi, type Browser, type TestApi } from '../setup/test-app.js';

/**
 * `UC-B16` — reset a forgotten password (`TP-425`, test `TP-437`).
 *
 * Almost nothing in this story can be checked without a database, because almost all of it is
 * claims about rows and about what two different requests look like from outside:
 *
 *   - *"only its hash is stored"* is a claim about a column, and the only way to prove it is to
 *     read the column and find the code is not in it.
 *   - *"the reply is the same as for a known one"* is a claim about **two** responses, and a unit
 *     test holding a fake Prisma proves only that the fake answered twice.
 *   - *"every existing session is revoked"* is a claim about other people's cookies, so it needs
 *     two browsers, a real session row each, and a 401 afterwards **while still holding them**.
 *   - *"an expired or used code"* needs rows whose timestamps are in the past, which is arranged
 *     here and cannot be faked by a clock.
 *
 * Every row this file needs it makes itself: it reads **no seeded customer**, because a test that
 * depends on `pnpm db:seed` having been run is green only on the machine it was written on.
 */

const ASK = '/api/v1/client/auth/password-reset';
const CONFIRM = '/api/v1/client/auth/password-reset/confirm';
const SIGN_IN = '/api/v1/client/auth/sign-in';
const REGISTER = '/api/v1/client/auth/register';
const ME = '/api/v1/client/auth/me';

/** Unique per run, so a re-run never trips over the rows the last one left. */
const run = Date.now().toString(36);
const addressFor = (name: string): string => `tp437.${name}.${run}@example.invalid`;

const FIRST_PASSWORD = 'the nile is long';
const NEW_PASSWORD = 'the nile is longer';

let api: TestApi;

/** A real account, made through the real endpoint. */
async function account(name: string): Promise<string> {
  const email = addressFor(name);
  const reply = await api.browser().call(REGISTER, {
    method: 'POST',
    body: JSON.stringify({
      email,
      password: FIRST_PASSWORD,
      firstName: 'Nour',
      lastName: 'Hassan',
      phone: `+2010${String(Date.now()).slice(-8)}`,
    }),
  });

  if (reply.status !== 201) throw new Error(`could not register: ${JSON.stringify(reply.body)}`);

  return email;
}

const ask = (email: string, browser: Browser = api.browser()) =>
  browser.call(ASK, { method: 'POST', body: JSON.stringify({ email }) });

const confirm = (body: Record<string, unknown>, browser: Browser = api.browser()) =>
  browser.call(CONFIRM, { method: 'POST', body: JSON.stringify(body) });

/**
 * The code that was just emailed, read out of the outbox.
 *
 * This is the only place a test may see it: the column holds an argon2 hash, so the plain code
 * exists nowhere else once the request has answered. Reading the message is also what a customer
 * does, which makes it the honest stand-in.
 */
async function emailedCode(email: string): Promise<string> {
  const message = await api.prisma.outboxMessage.findFirst({
    where: { toEmail: email, template: 'password_reset_code' },
    orderBy: { createdAt: 'desc' },
    select: { payload: true },
  });

  if (!message) throw new Error(`no reset code was emailed to ${email}`);

  return (message.payload as { code: string }).code;
}

/** The newest token row for this address, whatever state it is in. */
async function newestToken(email: string) {
  const token = await api.prisma.loginToken.findFirst({
    where: { customer: { email } },
    orderBy: { createdAt: 'desc' },
  });

  if (!token) throw new Error(`no login token for ${email}`);

  return token;
}

beforeAll(async () => {
  api = await startApi();
});

afterEach(async () => {
  // `D19`'s per-address counter and the per-IP guard both count across tests in this file, and a
  // wrong password here would otherwise lock out a later test for fifteen minutes.
  await api.prisma.signInAttempt.deleteMany();
});

afterAll(async () => {
  // The outbox does not cascade from a customer — it deliberately holds the address and not a
  // join (`TP-103`) — so it is cleared by address. `login_tokens` and the sessions do cascade.
  await api.prisma.outboxMessage.deleteMany({ where: { toEmail: { endsWith: `${run}@example.invalid` } } });
  await api.prisma.customer.deleteMany({ where: { email: { endsWith: `${run}@example.invalid` } } });
  await api.close();
});

describe('TP-425 asking for a code', () => {
  it('stores only the hash, and emails the code itself', async () => {
    const email = await account('hash');

    const reply = await ask(email);
    expect(reply.status).toBe(204);

    const code = await emailedCode(email);
    expect(code).toMatch(/^\d{6}$/);

    const token = await newestToken(email);
    // The whole promise of the column, read back: the code is not in it, and what is in it is an
    // argon2 digest. A SHA-256 of six digits would be reversible in seconds, which is why the
    // schema's comment about this column had to be rewritten (`TP-425`).
    expect(token.tokenHash).not.toContain(code);
    expect(token.tokenHash.startsWith('$argon2')).toBe(true);
    expect(token.channel).toBe('email_code');
    expect(token.attempts).toBe(0);
    expect(token.usedAt).toBeNull();

    const minutes = (token.expiresAt.getTime() - token.createdAt.getTime()) / 60_000;
    expect(Math.round(minutes)).toBe(RESET_CODE_MINUTES);
  });

  /**
   * The button in the email, and the one thing about it a test can know.
   *
   * The address is built from `PUBLIC_APP_URL` so that moving the dashboard moves the link with
   * no deploy of anything else, and the path is written out here and in the client dashboard's
   * own `paths.ts` — two workspaces that share no code by design. Each side pins the string, so
   * a rename fails on whichever side moved rather than arriving as a dead link in an inbox.
   */
  it('points the emailed button at the page that takes the code', async () => {
    const email = await account('link');

    await ask(email);

    const message = await api.prisma.outboxMessage.findFirst({
      where: { toEmail: email, template: 'password_reset_code' },
      orderBy: { createdAt: 'desc' },
      select: { payload: true },
    });

    const payload = message?.payload as { url: string; code: string; minutesValid: number };

    // Asked of the **running application**, not of `process.env`. The first version of this read
    // the variable directly and passed locally, where `backend/.env` sets it, then failed in CI,
    // where it is not set and the schema's development default answers instead. The rule being
    // tested is that the link comes from the app's configured address, so the app is what to ask
    // — the same lesson as turbo stripping `DATABASE_URL`: the local run was not the run CI does.
    const appUrl = api.get(ConfigService).publicAppUrl;

    expect(appUrl).not.toBe('');
    expect(payload.url).toBe(`${appUrl}/reset-password`);
    expect(payload.minutesValid).toBe(RESET_CODE_MINUTES);

    // The link carries no code and no token. One that did would reset the password of anybody
    // who could read the mailbox with a single click, and would be copied into chat messages and
    // bug reports with the code inside it.
    expect(payload.url).not.toContain(payload.code);
  });

  it('answers an address with no account exactly as it answers one with', async () => {
    const known = await account('known');
    const unknown = addressFor('nobody');

    const first = await ask(known);
    const second = await ask(unknown);

    // The criterion, asserted as the only thing that can carry a leak: the whole response.
    expect(second.status).toBe(first.status);
    expect(second.body).toEqual(first.body);

    // And nothing was written for the address that has no account.
    const wrote = await api.prisma.outboxMessage.count({ where: { toEmail: unknown } });
    expect(wrote).toBe(0);
  });

  it('stops every earlier code working, so only the newest one does', async () => {
    const email = await account('newest');

    await ask(email);
    const first = await emailedCode(email);
    await ask(email);
    const second = await emailedCode(email);

    expect(second).not.toBe(first);

    const stale = await confirm({ email, code: first, password: NEW_PASSWORD });
    expect(stale.status).toBe(401);
    // Not a bare refusal: the first code is a code this customer really was sent, so they are
    // told it has been superseded rather than that it "does not match" — which is true, useless,
    // and indistinguishable from a typo.
    expect(stale.body).toMatchObject({
      code: 'RESET_CODE_INVALID',
      details: { fields: [{ path: 'code', reason: 'already_used' }] },
    });

    const fresh = await confirm({ email, code: second, password: NEW_PASSWORD });
    expect(fresh.status).toBe(204);
  });

  it('sends nothing past the cap, and says nothing about having stopped', async () => {
    const email = await account('capped');

    for (let i = 0; i < RESET_CODES_PER_WINDOW; i += 1) {
      expect((await ask(email)).status).toBe(204);
    }

    const overTheCap = await ask(email);

    // Silent on purpose: a visible refusal here would be the same oracle the equal reply above
    // exists to close, for any address somebody points this form at.
    expect(overTheCap.status).toBe(204);

    const sent = await api.prisma.outboxMessage.count({
      where: { toEmail: email, template: 'password_reset_code' },
    });
    expect(sent).toBe(RESET_CODES_PER_WINDOW);
  });

  it('refuses an address that is not one', async () => {
    const reply = await confirm({ email: 'not-an-address', code: '000000', password: NEW_PASSWORD });

    expect(reply.status).toBe(422);
    expect(reply.body).toMatchObject({
      code: 'VALIDATION_FAILED',
      details: { fields: [{ path: 'email' }] },
    });
  });
});

describe('TP-425 spending a code', () => {
  it('changes the password, so the new one works and the old one does not', async () => {
    const email = await account('changes');
    await ask(email);

    const browser = api.browser();
    const reply = await confirm({ email, code: await emailedCode(email), password: NEW_PASSWORD }, browser);
    expect(reply.status).toBe(204);
    // No session is started: a flow whose purpose is to end every session does not end by
    // starting one. Asserted on the cookie rather than on the empty body, which a 204 has
    // whatever the handler intended.
    expect(browser.holds('tp_customer')).toBe(false);

    const withNew = await api
      .browser()
      .call(SIGN_IN, { method: 'POST', body: JSON.stringify({ email, password: NEW_PASSWORD }) });
    expect(withNew.status).toBe(200);

    const withOld = await api
      .browser()
      .call(SIGN_IN, { method: 'POST', body: JSON.stringify({ email, password: FIRST_PASSWORD }) });
    expect(withOld.status).toBe(401);
  });

  it('revokes every session, on every device, while they are still holding their cookies', async () => {
    const email = await account('revokes');

    const phone = api.browser('phone');
    const laptop = api.browser('laptop');
    for (const device of [phone, laptop]) {
      const signedIn = await device.call(SIGN_IN, {
        method: 'POST',
        body: JSON.stringify({ email, password: FIRST_PASSWORD }),
      });
      expect(signedIn.status).toBe(200);
      expect((await device.call(ME)).status).toBe(200);
    }

    await ask(email);
    expect((await confirm({ email, code: await emailedCode(email), password: NEW_PASSWORD })).status).toBe(
      204,
    );

    // Still holding the cookie, and still refused: the session is a row (`D13`), so revoking it
    // is something the server can actually do — which is the whole reason this is provable.
    for (const device of [phone, laptop]) {
      expect(device.holds('tp_customer')).toBe(true);
      expect((await device.call(ME)).status).toBe(401);
    }

    const live = await api.prisma.customerSession.count({
      where: { customer: { email }, revokedAt: null },
    });
    expect(live).toBe(0);
  });

  it('spends the code, so the same one cannot be used twice', async () => {
    const email = await account('twice');
    await ask(email);
    const code = await emailedCode(email);

    expect((await confirm({ email, code, password: NEW_PASSWORD })).status).toBe(204);

    const again = await confirm({ email, code, password: 'a third password' });

    // The code was right, so the reason may be said: this is criterion 4's "clear error".
    expect(again.status).toBe(401);
    expect(again.body).toMatchObject({
      code: 'RESET_CODE_INVALID',
      details: { fields: [{ path: 'code', reason: 'already_used' }] },
    });

    // And the second password was not applied.
    const stillNew = await api
      .browser()
      .call(SIGN_IN, { method: 'POST', body: JSON.stringify({ email, password: NEW_PASSWORD }) });
    expect(stillNew.status).toBe(200);
  });

  it('says a right code has expired, and does not say it to a wrong one', async () => {
    const email = await account('expired');
    await ask(email);
    const code = await emailedCode(email);

    // **Both dates move, because in the real world they move together.** The first version of
    // this test back-dated `expiresAt` alone and left `createdAt` at now — and it passed against
    // a command that could not answer `expired` at all, because the lookup window was as short as
    // the code's own life, so a lapsed token had already fallen out of the search. Found an hour
    // later by typing a real code into the running API (`RESET_CODE_LOOKUP_MINUTES`).
    // Made half an hour ago and therefore expired a quarter of an hour ago: inside the window
    // that recognises a code, outside the quarter-hour it works for. That is the state somebody
    // reaches by coming back to the tab, and the one this test originally could not produce.
    const token = await newestToken(email);
    const madeAt = new Date(Date.now() - 30 * 60_000);
    await api.prisma.loginToken.update({
      where: { id: token.id },
      data: { createdAt: madeAt, expiresAt: new Date(madeAt.getTime() + RESET_CODE_MINUTES * 60_000) },
    });

    // A **wrong** code against the same lapsed token says nothing at all. This is the leak the
    // order inside the command exists to close: checking the state first would answer "expired"
    // here, and "expired" is an answer to *does this address have an account*.
    const guessed = await confirm({ email, code: '000000', password: NEW_PASSWORD });
    expect(guessed.status).toBe(401);
    expect(guessed.body).toMatchObject({ code: 'RESET_CODE_INVALID' });
    expect((guessed.body as { details?: unknown }).details).toBeUndefined();

    const right = await confirm({ email, code, password: NEW_PASSWORD });
    expect(right.status).toBe(401);
    expect(right.body).toMatchObject({
      details: { fields: [{ path: 'code', reason: 'expired' }] },
    });

    // Nothing was changed by either.
    const signIn = await api
      .browser()
      .call(SIGN_IN, { method: 'POST', body: JSON.stringify({ email, password: FIRST_PASSWORD }) });
    expect(signIn.status).toBe(200);
  });

  it('burns the code after five wrong answers, and says so to a right one', async () => {
    const email = await account('burnt');
    await ask(email);
    const code = await emailedCode(email);
    const wrong = code === '000000' ? '111111' : '000000';

    for (let i = 0; i < RESET_CODE_MAX_ATTEMPTS; i += 1) {
      const reply = await confirm({ email, code: wrong, password: NEW_PASSWORD });
      expect(reply.status).toBe(401);
      // Bare every time: a guesser is never told how close they are, nor how many are left.
      expect((reply.body as { details?: unknown }).details).toBeUndefined();
    }

    expect((await newestToken(email)).attempts).toBe(RESET_CODE_MAX_ATTEMPTS);

    const right = await confirm({ email, code, password: NEW_PASSWORD });
    expect(right.status).toBe(401);
    expect(right.body).toMatchObject({
      details: { fields: [{ path: 'code', reason: 'too_many_attempts' }] },
    });

    // The real code no longer works, which is the point of the counter.
    const signIn = await api
      .browser()
      .call(SIGN_IN, { method: 'POST', body: JSON.stringify({ email, password: FIRST_PASSWORD }) });
    expect(signIn.status).toBe(200);
  });

  it('refuses a short password before it spends the code', async () => {
    const email = await account('short');
    await ask(email);
    const code = await emailedCode(email);

    const tooShort = await confirm({ email, code, password: 'nile' });
    expect(tooShort.status).toBe(422);
    expect(tooShort.body).toMatchObject({ details: { fields: [{ path: 'password' }] } });

    // The code survives a password that was never going to be accepted: making somebody ask for
    // a new code because they typed a short one is a dead end with no reason behind it.
    expect((await newestToken(email)).usedAt).toBeNull();
    expect((await confirm({ email, code, password: NEW_PASSWORD })).status).toBe(204);
  });

  it('tells an address with no account nothing at all', async () => {
    const reply = await confirm({ email: addressFor('ghost'), code: '000000', password: NEW_PASSWORD });

    expect(reply.status).toBe(401);
    expect(reply.body).toMatchObject({ code: 'RESET_CODE_INVALID' });
    expect((reply.body as { details?: unknown }).details).toBeUndefined();
  });

  it('tells an address that never asked nothing either', async () => {
    const email = await account('never-asked');

    const reply = await confirm({ email, code: '000000', password: NEW_PASSWORD });

    expect(reply.status).toBe(401);
    expect((reply.body as { details?: unknown }).details).toBeUndefined();
  });
});
