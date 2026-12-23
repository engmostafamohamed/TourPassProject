import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import { startApi, type Browser, type TestApi } from '../setup/test-app.js';

/**
 * `UC-B15` — create an account while confirming the booking (`TP-424`, test `TP-431`).
 *
 * Two of this story's four acceptance criteria cannot be checked without a database, which is
 * why they are here rather than beside the command:
 *
 *   - "refused **before anything is saved**" is a claim about rows, and a unit test holding a
 *     fake Prisma can only say the fake was not called.
 *   - "records **when and where** it was given (Law 151 of 2020)" is a claim about what is
 *     written down, and proving it means reading the row back.
 *
 * The third reason is the one that earned this file: a duplicate email answered **500** instead
 * of `EMAIL_TAKEN` all the way to a running API, because the handler read `meta.target` and
 * Prisma 7 reports the constraint name at `meta.driverAdapterError.cause.constraint.index`. It
 * type-checked, and it passed eight unit tests written against a hand-made error of the wrong
 * shape. A real insert against a real unique index is the only thing that catches that.
 */

const REGISTER = '/api/v1/client/auth/register';
const ME = '/api/v1/client/auth/me';

/** Unique per run, so a re-run never trips over the rows the last one left. */
const run = Date.now().toString(36);
const addressFor = (name: string): string => `tp431.${name}.${run}@example.invalid`;

interface Account {
  email: string;
  password: string;
  firstName: string;
  lastName: string;
  phone?: string | null;
  whatsappOptIn?: boolean;
  locale?: 'en' | 'ar';
  country?: string | null;
}

const accountFor = (name: string, extra: Partial<Account> = {}): Account => ({
  email: addressFor(name),
  password: 'the nile is long',
  firstName: 'Nour',
  lastName: 'Hassan',
  ...extra,
});

let api: TestApi;

beforeAll(async () => {
  api = await startApi();
});

afterAll(async () => {
  // Cascades take the consent row and any session with them.
  await api.prisma.customer.deleteMany({ where: { email: { endsWith: `${run}@example.invalid` } } });
  await api.close();
});

const register = (browser: Browser, account: Account) =>
  browser.call<Record<string, unknown>>(REGISTER, { method: 'POST', body: JSON.stringify(account) });

describe('UC-B15 create an account', () => {
  it('creates the account and signs the person in (TP-431)', async () => {
    const browser = api.browser();
    const account = accountFor('signed-in', { locale: 'ar', country: 'EG' });

    const created = await register(browser, account);
    expect(created.status).toBe(201);
    expect(created.body).toMatchObject({
      email: account.email,
      firstName: 'Nour',
      lastName: 'Hassan',
      country: 'EG',
    });

    // Signed in *by that request*: the cookie it set is the only thing this browser carries.
    expect(browser.holds('tp_customer')).toBe(true);

    const me = await browser.call<{ id: string }>(ME);
    expect(me.status).toBe(200);
    expect(me.body.id).toBe((created.body as { id: string }).id);
  });

  it('refuses a password under eight characters before anything is saved (TP-431)', async () => {
    const browser = api.browser();
    const account = accountFor('short-password', { password: 'nile' });

    const before = await api.prisma.customer.count();
    const refused = await register(browser, account);
    const after = await api.prisma.customer.count();

    expect(refused.status).toBe(422);
    expect(refused.body).toMatchObject({ code: 'VALIDATION_FAILED' });
    // Naming the field, so a form can show it under the right input rather than at the top.
    // Under `details`, which is where `ProblemDetails` carries the safe extra fields.
    // `too_small` is zod's reason, not `domain/password.ts`'s `too_short`: the DTO bounds the
    // password with the same exported constants, so the pipe refuses it first and this test has
    // always been about the pipe. One path either way, which is what a form needs (`D51`).
    expect(refused.body).toMatchObject({
      details: { fields: [{ path: 'password', reason: 'too_small', message: 'At least 8 characters.' }] },
    });

    // The criterion is "before anything is saved", which is a claim about rows and is why this
    // test exists at all.
    expect(after).toBe(before);
    expect(await api.prisma.customer.findUnique({ where: { email: account.email } })).toBeNull();
    expect(browser.holds('tp_customer')).toBe(false);
  });

  it('refuses an address that already has an account, and leaves the first one working (TP-431)', async () => {
    const first = api.browser();
    const account = accountFor('taken');
    expect((await register(first, account)).status).toBe(201);

    const second = api.browser();
    const again = await register(second, { ...account, firstName: 'Someone', lastName: 'Else' });

    expect(again.status).toBe(409);
    expect(again.body).toMatchObject({ code: 'EMAIL_TAKEN' });
    // "Asked to sign in instead" needs the form to know *which* field was the problem.
    //
    // **This is where `TP-454` was found and this is the assertion it changed.** The comment that
    // stood here said a conflict answers `details.field: 'email'`, a bare string, while a
    // validation failure answers `details.fields: [{ path, message }]`, a list — two shapes for
    // one question, asserted as they were rather than as they ought to be, and written down on
    // `TP-431` because changing them changes the contract. `D51` changed the contract: a conflict
    // about one field is a list of one, in the same `details.fields` as everything else.
    expect(again.body).toMatchObject({
      details: { fields: [{ path: 'email', reason: 'taken' }] },
    });
    expect(second.holds('tp_customer')).toBe(false);

    // The first account is untouched — the second attempt did not overwrite the name.
    const me = await first.call<{ firstName: string }>(ME);
    expect(me.status).toBe(200);
    expect(me.body.firstName).toBe('Nour');
  });

  it('refuses a phone number that is already on another account (TP-431)', async () => {
    const phone = `+2010${run.slice(-8).padStart(8, '0')}`;

    expect((await register(api.browser(), accountFor('phone-first', { phone }))).status).toBe(201);

    const clash = await register(api.browser(), accountFor('phone-second', { phone }));
    expect(clash.status).toBe(409);
    // Not EMAIL_TAKEN: that would send them to sign in with an address that has no account.
    expect(clash.body).toMatchObject({
      code: 'PHONE_TAKEN',
      details: { fields: [{ path: 'phone', reason: 'taken' }] },
    });
  });

  it('records when and where the WhatsApp consent was given (TP-431)', async () => {
    const browser = api.browser();
    const account = accountFor('consented', { phone: `+20100${run.slice(-7)}`, whatsappOptIn: true });

    const asked = new Date();
    const created = await register(browser, account);
    expect(created.status).toBe(201);

    const consent = await api.prisma.contactConsent.findUnique({
      where: { customerId: (created.body as { id: string }).id },
    });

    expect(consent?.whatsappOptIn).toBe(true);
    // Law 151 of 2020 expects consent to be provable, which means when and where, not just that.
    expect(consent?.optInAt).toBeInstanceOf(Date);
    expect(consent?.optInAt?.getTime()).toBeGreaterThanOrEqual(asked.getTime() - 1000);
    expect(consent?.optInSource).toBe('client-dashboard/register');
  });

  it('starts the consent unticked, and records no date when nothing was agreed to (TP-431)', async () => {
    const created = await register(api.browser(), accountFor('no-consent'));
    expect(created.status).toBe(201);

    const consent = await api.prisma.contactConsent.findUnique({
      where: { customerId: (created.body as { id: string }).id },
    });

    // The prototype ticked this box by default; D38 says it starts false. A row is created
    // either way, so there is somewhere to record a later opt-in.
    expect(consent).not.toBeNull();
    expect(consent?.whatsappOptIn).toBe(false);
    // An `optInAt` on a `false` opt-in would read as consent to any report that goes looking.
    expect(consent?.optInAt).toBeNull();
    expect(consent?.optInSource).toBeNull();
  });

  it('holds one account per address, whatever case it was typed in (TP-431)', async () => {
    const account = accountFor('casing');
    expect((await register(api.browser(), account)).status).toBe(201);

    const shouted = await register(api.browser(), { ...account, email: account.email.toUpperCase() });
    expect(shouted.status).toBe(409);
    expect(shouted.body).toMatchObject({ code: 'EMAIL_TAKEN' });

    // And the stored address is the lower-cased one, which is the spelling it is held under.
    const rows = await api.prisma.customer.findMany({
      where: { email: { in: [account.email, account.email.toUpperCase()] } },
      select: { email: true },
    });
    expect(rows).toEqual([{ email: account.email }]);
  });
});
