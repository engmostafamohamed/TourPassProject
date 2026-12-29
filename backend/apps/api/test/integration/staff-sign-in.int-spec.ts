import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import { hashPassword, SecretBox } from '../../src/platform/crypto/index.js';
import {
  CHALLENGE_MAX_ATTEMPTS,
  MAX_FAILED_SIGN_INS,
  newTotpSecret,
  totpCodeFor,
} from '../../src/modules/iam/index.js';
import { startApi, type Browser, type TestApi } from '../setup/test-app.js';

/**
 * `UC-S01` — a staff member signs in with 2FA (`TP-54`, test `TP-324`).
 *
 * Four acceptance criteria, and three of them are statements about rows that no unit test can
 * make: *"the code is required before access"* (a session row that must not exist yet), *"five
 * wrong passwords lock the account and the owner is alerted"* (a status and an outbox row), and
 * *"every sign-in is recorded in the audit log"* (`audit_log`). The fourth, the menu, is the
 * `levels` map this suite reads off a real role's real grants.
 *
 * **It builds its own staff member, role and permissions** and deletes them afterwards. An
 * integration test may not read a seeded row (`TP-42`): CI migrates an empty database and never
 * seeds it, so a test that signed in as the prototype's `omar@tourpass.com` would be green on
 * this machine and red in CI. Permissions are the one exception and are left behind — the code
 * is a primary key shared with the catalogue the seed writes, so these are `upsert`ed rather
 * than created, and deleting one would delete the seed's.
 */

const SIGN_IN = '/api/v1/admin/auth/sign-in';
const VERIFY = '/api/v1/admin/auth/verify';
const SIGN_OUT = '/api/v1/admin/auth/sign-out';
const ME = '/api/v1/admin/auth/me';

const PASSWORD = 'the nile is long';
const run = Date.now().toString(36);
const addressFor = (name: string): string => `tp324.${name}.${run}@example.invalid`;

/** The grants this suite's role holds, chosen so the grid has two different levels in it. */
const GRANTS = [
  { permissionCode: 'bookings.view', level: 'view' as const },
  { permissionCode: 'bookings.edit', level: 'edit' as const },
  { permissionCode: 'programmes.view', level: 'view' as const },
];

let api: TestApi;
let roleId: string;

beforeAll(async () => {
  api = await startApi();

  const role = await api.prisma.role.create({
    data: { code: `tp324-${run}`, name: { en: 'Test role', ar: 'دور اختبار' } },
  });
  roleId = role.id;

  for (const grant of GRANTS) {
    await api.prisma.permission.upsert({
      where: { code: grant.permissionCode },
      update: {},
      create: { code: grant.permissionCode, module: grant.permissionCode.split('.')[0] ?? '' },
    });
    await api.prisma.rolePermission.create({
      data: { roleId, permissionCode: grant.permissionCode, level: grant.level },
    });
  }

  // Somebody for the lock alert to go to. The command reads the owner out of the table rather
  // than from configuration, because the person who owns the business is a row in it.
  const ownerRole = await api.prisma.role.upsert({
    where: { code: 'owner' },
    update: {},
    create: { code: 'owner', name: { en: 'Owner', ar: 'المالك' }, system: true },
  });
  await api.prisma.staff.create({
    data: {
      email: addressFor('owner'),
      name: 'The owner',
      passwordHash: '!',
      roleId: ownerRole.id,
    },
  });
});

/**
 * The address the alert is owed to, asked of the database the way the command asks.
 *
 * **Not this file's own fixture**, and the first version of this suite made exactly that
 * mistake: it asserted the fixture's address and failed on a developer's machine, where
 * `pnpm db:seed` has already put an older owner in the table — green in CI, red here, which is
 * the worse of the two directions. The owner is created above so that CI's empty database has
 * one at all; which one the command picks is the rule being tested, so it is read and not
 * assumed (`TP-42`: an integration test may not read a seeded row — or assert against one).
 */
async function oldestActiveOwner(): Promise<string> {
  const owner = await api.prisma.staff.findFirstOrThrow({
    where: { role: { code: 'owner' }, status: 'active' },
    select: { email: true },
    orderBy: { createdAt: 'asc' },
  });

  return owner.email;
}

afterAll(async () => {
  const mine = { endsWith: `${run}@example.invalid` };
  const staff = await api.prisma.staff.findMany({ where: { email: mine }, select: { id: true } });
  const ids = staff.map((row) => row.id);

  // Challenges and sessions cascade from the staff row; the audit log and the outbox do not —
  // one is append-only by design and the other has no foreign key at all (`TP-459`).
  //
  // **By subject, not only by address.** The lock alert goes to whoever owns the business, which
  // on a seeded machine is not this file's fixture — so deleting by `toEmail` alone left two
  // `staff_locked` rows behind, and `email-outbox.int-spec.ts`'s dispatcher claims everything
  // due by design. Fourth time this repository has learnt that a suite cleans up what it creates
  // (`TP-53`, `TP-371`, `TP-459`).
  await api.prisma.outboxMessage.deleteMany({
    where: { OR: [{ toEmail: mine }, { subjectKind: 'staff', subjectId: { in: ids } }] },
  });
  await api.prisma.auditLog.deleteMany({ where: { entityId: { in: ids } } });
  await api.prisma.staff.deleteMany({ where: { email: mine } });
  await api.prisma.rolePermission.deleteMany({ where: { roleId } });
  await api.prisma.role.deleteMany({ where: { code: `tp324-${run}` } });
  await api.close();
});

interface Member {
  id: string;
  email: string;
  secret: string | null;
}

/** A staff member, written the way `TP-72`'s screen will write one. */
async function staffMember(
  name: string,
  options: { twoFactor?: boolean; status?: 'active' | 'locked' | 'disabled' } = {},
): Promise<Member> {
  const twoFactor = options.twoFactor ?? true;
  const secret = twoFactor ? newTotpSecret() : null;
  const email = addressFor(name);

  const row = await api.prisma.staff.create({
    data: {
      email,
      name: `Test ${name}`,
      passwordHash: await hashPassword(PASSWORD),
      roleId,
      status: options.status ?? 'active',
      twoFactorOn: twoFactor,
      // Encrypted with the running application's own box, which is the only thing that can read
      // it back — a plaintext secret in this column would make the whole column's name a lie.
      totpSecretEncrypted: secret === null ? null : api.get(SecretBox).encrypt(secret),
    },
  });

  return { id: row.id, email, secret };
}

const password = (browser: Browser, email: string, pass = PASSWORD) =>
  browser.call<{ next: string; challengeToken: string | null }>(SIGN_IN, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ email, password: pass }),
  });

const verify = (browser: Browser, challengeToken: string, code: string) =>
  browser.call<Record<string, unknown>>(VERIFY, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ challengeToken, code }),
  });

describe('TP-54 the code is required before access', () => {
  it('answers a challenge, sets no cookie and writes no session', async () => {
    const member = await staffMember('gate');
    const browser = api.browser();

    const started = await password(browser, member.email);

    expect(started.status).toBe(200);
    expect(started.body.next).toBe('verify');
    expect(started.body.challengeToken).toEqual(expect.any(String));
    // The claim the whole criterion rests on, and the only place it can be made.
    expect(browser.holds('tp_staff')).toBe(false);
    expect(await api.prisma.staffSession.count({ where: { staffId: member.id } })).toBe(0);
  });

  it('refuses everything until the code is given', async () => {
    const member = await staffMember('locked-out');
    const browser = api.browser();

    await password(browser, member.email);

    expect((await browser.call(ME)).status).toBe(401);
  });

  it('signs them in on the right code, and only then', async () => {
    const member = await staffMember('right-code');
    const browser = api.browser();

    const started = await password(browser, member.email);
    const done = await verify(browser, started.body.challengeToken ?? '', totpCodeFor(member.secret ?? ''));

    expect(done.status).toBe(200);
    expect(browser.holds('tp_staff')).toBe(true);
    expect(await api.prisma.staffSession.count({ where: { staffId: member.id, revokedAt: null } })).toBe(1);
    expect((await browser.call(ME)).status).toBe(200);
  });

  it('stores the challenge as a hash and never as the token', async () => {
    const member = await staffMember('hashed');
    const browser = api.browser();

    const started = await password(browser, member.email);
    const row = await api.prisma.staffSignInChallenge.findFirstOrThrow({
      where: { staffId: member.id },
      select: { tokenHash: true },
    });

    expect(row.tokenHash).not.toBe(started.body.challengeToken);
  });

  it('ends an earlier challenge when the password is given again', async () => {
    // Which is what makes signing in again invalidate a token left on another device — and what
    // keeps the table at one row per staff member with no sweep to forget.
    const member = await staffMember('restart');
    const first = await password(api.browser(), member.email);
    const second = await password(api.browser(), member.email);

    expect(await api.prisma.staffSignInChallenge.count({ where: { staffId: member.id } })).toBe(1);

    const stale = await verify(
      api.browser(),
      first.body.challengeToken ?? '',
      totpCodeFor(member.secret ?? ''),
    );
    expect(stale.status).toBe(409);

    const fresh = await verify(
      api.browser(),
      second.body.challengeToken ?? '',
      totpCodeFor(member.secret ?? ''),
    );
    expect(fresh.status).toBe(200);
  });

  it('refuses the same code twice, even inside its own thirty seconds', async () => {
    const member = await staffMember('replay');
    const code = totpCodeFor(member.secret ?? '');

    const first = await password(api.browser(), member.email);
    expect((await verify(api.browser(), first.body.challengeToken ?? '', code)).status).toBe(200);

    const second = await password(api.browser(), member.email);
    const replay = await verify(api.browser(), second.body.challengeToken ?? '', code);

    expect(replay.status).toBe(401);
    expect((replay.body as { code: string }).code).toBe('TWO_FACTOR_INVALID');
  });

  it('spends a challenge after its wrong codes and sends them back to the password', async () => {
    const member = await staffMember('exhausted');
    const started = await password(api.browser(), member.email);
    const token = started.body.challengeToken ?? '';

    for (let attempt = 0; attempt < CHALLENGE_MAX_ATTEMPTS; attempt += 1) {
      expect((await verify(api.browser(), token, '000000')).status).toBe(401);
    }

    // The right code now, and it is too late: the challenge is spent, not the account.
    const late = await verify(api.browser(), token, totpCodeFor(member.secret ?? ''));
    expect(late.status).toBe(409);
    expect((late.body as { code: string }).code).toBe('TWO_FACTOR_EXPIRED');

    // And the account itself is untouched — a wrong code is not a wrong password.
    const staff = await api.prisma.staff.findUniqueOrThrow({
      where: { id: member.id },
      select: { failedSignIns: true, status: true },
    });
    expect(staff).toEqual({ failedSignIns: 0, status: 'active' });
  });

  it('answers the same for a token that names nothing at all', async () => {
    const refusal = await verify(api.browser(), 'not-a-real-token', '000000');

    expect(refusal.status).toBe(409);
    expect((refusal.body as { code: string }).code).toBe('TWO_FACTOR_EXPIRED');
  });

  it('signs in an account with no second factor on the password alone', async () => {
    // Criterion 1 is conditional — *"given a staff member with 2FA enabled"* — and enrolment is
    // its own command nothing has built, so the flag on the row is what decides.
    const member = await staffMember('no-2fa', { twoFactor: false });
    const browser = api.browser();

    const started = await password(browser, member.email);

    expect(started.body.next).toBe('done');
    expect(browser.holds('tp_staff')).toBe(true);
    expect((await browser.call(ME)).status).toBe(200);
  });
});

describe('TP-54 one refusal for every reason', () => {
  it('answers an unknown address exactly as a wrong password', async () => {
    const member = await staffMember('same-refusal');

    const unknown = await password(api.browser(), addressFor('nobody'));
    const wrong = await password(api.browser(), member.email, 'not the password');

    expect(unknown.status).toBe(401);
    expect(wrong.status).toBe(401);
    expect(unknown.body).toMatchObject({ code: 'SIGN_IN_INVALID' });
    // Compared against each other, which is the only way to claim two refusals are
    // indistinguishable.
    const detailOf = (body: unknown): string => (body as { detail: string }).detail;
    expect(detailOf(unknown.body)).toBe(detailOf(wrong.body));
  });

  it('answers a locked account with the right password exactly the same', async () => {
    const member = await staffMember('already-locked', { status: 'locked' });

    const refusal = await password(api.browser(), member.email);

    expect(refusal.status).toBe(401);
    expect(refusal.body).toMatchObject({ code: 'SIGN_IN_INVALID' });
  });

  it('answers a disabled account with the right password exactly the same', async () => {
    const member = await staffMember('disabled', { status: 'disabled' });

    const refusal = await password(api.browser(), member.email);

    expect(refusal.status).toBe(401);
    expect(refusal.body).toMatchObject({ code: 'SIGN_IN_INVALID' });
  });
});

describe('TP-54 five wrong passwords lock the account and tell the owner', () => {
  it('locks on the fifth and writes exactly one message to the owner', async () => {
    const member = await staffMember('lockout');

    for (let attempt = 1; attempt <= MAX_FAILED_SIGN_INS; attempt += 1) {
      expect((await password(api.browser(), member.email, 'wrong')).status).toBe(401);
    }

    const staff = await api.prisma.staff.findUniqueOrThrow({
      where: { id: member.id },
      select: { status: true, failedSignIns: true },
    });
    expect(staff).toEqual({ status: 'locked', failedSignIns: MAX_FAILED_SIGN_INS });

    const messages = await api.prisma.outboxMessage.findMany({
      where: { subjectId: member.id, template: 'staff_locked' },
      select: { toEmail: true, status: true, payload: true },
    });
    expect(messages).toHaveLength(1);
    expect(messages[0]?.toEmail).toBe(await oldestActiveOwner());
    // Written, not sent: the dispatcher is the worker's job (`D36`).
    expect(messages[0]?.status).toBe('pending');
    expect(messages[0]?.payload).toMatchObject({ staffEmail: member.email, failedAttempts: 5 });
  });

  it('does not email the owner again when a locked account is tried once more', async () => {
    // Otherwise a determined attacker turns the alert into a way of flooding the one mailbox
    // that is supposed to notice them.
    const member = await staffMember('no-second-alert');

    for (let attempt = 1; attempt <= MAX_FAILED_SIGN_INS + 3; attempt += 1) {
      await password(api.browser(), member.email, 'wrong');
    }

    const messages = await api.prisma.outboxMessage.count({
      where: { subjectId: member.id, template: 'staff_locked' },
    });
    expect(messages).toBe(1);
  });

  it('clears the count when the right password and code follow four mistakes', async () => {
    const member = await staffMember('forgiven');

    for (let attempt = 1; attempt < MAX_FAILED_SIGN_INS; attempt += 1) {
      await password(api.browser(), member.email, 'wrong');
    }
    const started = await password(api.browser(), member.email);
    await verify(api.browser(), started.body.challengeToken ?? '', totpCodeFor(member.secret ?? ''));

    const staff = await api.prisma.staff.findUniqueOrThrow({
      where: { id: member.id },
      select: { status: true, failedSignIns: true, lastLoginAt: true },
    });
    expect(staff.failedSignIns).toBe(0);
    expect(staff.status).toBe('active');
    expect(staff.lastLoginAt).not.toBeNull();
  });
});

describe('TP-54 every sign-in is recorded', () => {
  it('writes one row for a sign-in, naming who and from where', async () => {
    const member = await staffMember('audited');
    const started = await password(api.browser(), member.email);
    await verify(api.browser(), started.body.challengeToken ?? '', totpCodeFor(member.secret ?? ''));

    const rows = await api.prisma.auditLog.findMany({
      where: { entityId: member.id, action: 'staff.sign-in' },
      select: { actorType: true, actorId: true, entity: true, ip: true },
    });

    expect(rows).toHaveLength(1);
    expect(rows[0]).toMatchObject({ actorType: 'staff', actorId: member.id, entity: 'staff' });
    expect(rows[0]?.ip).not.toBeNull();
  });

  it('writes a row for a refusal too, which is the one place a failure is the interesting part', async () => {
    const member = await staffMember('audited-failure');
    await password(api.browser(), member.email, 'wrong');

    const rows = await api.prisma.auditLog.findMany({
      where: { entityId: member.id },
      select: { action: true },
    });

    expect(rows.map((row) => row.action)).toEqual(['staff.sign-in-failed']);
  });

  it('records the lock as a lock', async () => {
    const member = await staffMember('audited-lock');
    for (let attempt = 1; attempt <= MAX_FAILED_SIGN_INS; attempt += 1) {
      await password(api.browser(), member.email, 'wrong');
    }

    const rows = await api.prisma.auditLog.findMany({
      where: { entityId: member.id, action: 'staff.lock' },
      select: { before: true, after: true },
    });

    expect(rows).toHaveLength(1);
    expect(rows[0]?.before).toMatchObject({ status: 'active' });
    expect(rows[0]?.after).toMatchObject({ status: 'locked', failedSignIns: 5 });
  });
});

describe('TP-54 the menu comes from the server', () => {
  it('answers the sections the role reaches, at the level it reaches them', async () => {
    const member = await staffMember('menu');
    const browser = api.browser();
    const started = await password(browser, member.email);
    await verify(browser, started.body.challengeToken ?? '', totpCodeFor(member.secret ?? ''));

    const me = await browser.call<{
      levels: Record<string, number>;
      roleCode: string;
      roleName: { en: string; ar: string };
    }>(ME);

    expect(me.status).toBe(200);
    // Read off real grants in a real table: `bookings.view` and `bookings.edit` reduce to 2.
    expect(me.body.levels).toEqual({ bookings: 2, programmes: 1 });
    expect(me.body.roleCode).toBe(`tp324-${run}`);
    // The name is data, out of the role's own translated column — which is what lets `TP-72`
    // create a tenth role without a key being written into the dashboard's catalogue.
    expect(me.body.roleName).toEqual({
      en: 'Test role',
      ar: '\u062f\u0648\u0631 \u0627\u062e\u062a\u0628\u0627\u0631',
    });
  });

  it('never answers the password hash or the secret', async () => {
    const member = await staffMember('no-secrets');
    const browser = api.browser();
    const started = await password(browser, member.email);
    await verify(browser, started.body.challengeToken ?? '', totpCodeFor(member.secret ?? ''));

    const me = await browser.call(ME);
    const body = JSON.stringify(me.body);

    expect(body).not.toContain(member.secret ?? 'unreachable');
    expect(body).not.toContain('passwordHash');
    expect(body).not.toContain('$argon2');
  });
});

describe('TP-54 signing out', () => {
  it('revokes the row and clears the cookie, and the next request is anonymous', async () => {
    const member = await staffMember('sign-out');
    const browser = api.browser();
    const started = await password(browser, member.email);
    await verify(browser, started.body.challengeToken ?? '', totpCodeFor(member.secret ?? ''));

    expect((await browser.call(SIGN_OUT, { method: 'POST' })).status).toBe(204);

    expect(browser.holds('tp_staff')).toBe(false);
    expect((await browser.call(ME)).status).toBe(401);
    expect(await api.prisma.staffSession.count({ where: { staffId: member.id, revokedAt: null } })).toBe(0);
  });

  it('succeeds for a browser that was never signed in', async () => {
    expect((await api.browser().call(SIGN_OUT, { method: 'POST' })).status).toBe(204);
  });

  it('is one portal only: a staff cookie opens no client route', async () => {
    // `audienceForPath` decides which cookie a prefix may read (`D39`), so a staff session is
    // not a customer session however valid it is.
    const member = await staffMember('one-portal');
    const browser = api.browser();
    const started = await password(browser, member.email);
    await verify(browser, started.body.challengeToken ?? '', totpCodeFor(member.secret ?? ''));

    expect((await browser.call('/api/v1/client/auth/me')).status).toBe(401);
  });
});
