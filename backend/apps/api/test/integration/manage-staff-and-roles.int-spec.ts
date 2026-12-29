import { PERMISSION_CATALOG } from '@tourpass/shared';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import {
  AcceptInviteCommand,
  INVITE_DAYS,
  newTotpSecret,
  TOTP_PERIOD_SECONDS,
  totpCodeFor,
} from '../../src/modules/iam/index.js';
import { hashPassword, SecretBox } from '../../src/platform/crypto/index.js';
import { startApi, type Browser, type TestApi } from '../setup/test-app.js';

/**
 * `UC-S20` — the owner manages staff and roles (`TP-72`, test `TP-296`).
 *
 * Three acceptance criteria, and every one of them is a claim about rows:
 *
 * 1. the role grid is what the permission guard compares against — so the test reads a grid off
 *    the API, changes it, and then watches the **guard** behave differently;
 * 2. an invited colleague sets a password **and** a second factor before first access — so the
 *    test follows the emailed link and then signs in with what it chose;
 * 3. disabling somebody ends all their sessions — so the test watches a live cookie stop
 *    working **while it is still being held**.
 *
 * **It builds everything it reads** and deletes it afterwards (`TP-42`): CI migrates an empty
 * database and never seeds it. Permissions are the exception — the code is a primary key shared
 * with the catalogue the seed writes — so they are `upsert`ed and left behind.
 */

const STAFF = '/api/v1/admin/staff';
const ROLES = '/api/v1/admin/roles';
const SIGN_IN = '/api/v1/admin/auth/sign-in';
const VERIFY = '/api/v1/admin/auth/verify';
const ME = '/api/v1/admin/auth/me';
const invitePath = (token: string) => `/api/v1/admin/auth/invite/${token}`;

const PASSWORD = 'the nile is long';
const run = Date.now().toString(36);
const addressFor = (name: string): string => `tp296.${name}.${run}@example.invalid`;

/** The owner's grid: everything, so this actor can be refused by a rule rather than by a level. */
const OWNER_GRANTS = [
  { permissionCode: 'team.view', level: 'view' as const },
  { permissionCode: 'team.edit', level: 'edit' as const },
  { permissionCode: 'team.invite', level: 'edit' as const },
  { permissionCode: 'team.disable', level: 'edit' as const },
  { permissionCode: 'team.roles.edit', level: 'full' as const },
  { permissionCode: 'settings.view', level: 'view' as const },
];

let api: TestApi;
let ownerRoleId: string;
let plainRoleId: string;
let editableRoleId: string;

beforeAll(async () => {
  api = await startApi();

  for (const grant of OWNER_GRANTS) {
    await api.prisma.permission.upsert({
      where: { code: grant.permissionCode },
      update: {},
      create: { code: grant.permissionCode, module: grant.permissionCode.split('.')[0] ?? '' },
    });
  }

  // `system: true`, because the owner is built in and a built-in role cannot be edited — which
  // is one of the three refusals this suite checks.
  const owner = await api.prisma.role.upsert({
    where: { code: 'owner' },
    update: {},
    create: { code: 'owner', name: { en: 'Owner', ar: 'المالك' }, system: true },
  });
  ownerRoleId = owner.id;

  for (const grant of OWNER_GRANTS) {
    await api.prisma.rolePermission.upsert({
      where: { roleId_permissionCode: { roleId: ownerRoleId, permissionCode: grant.permissionCode } },
      update: { level: grant.level },
      create: { roleId: ownerRoleId, ...grant },
    });
  }

  // Somebody with no team access at all, for the 403s.
  const plain = await api.prisma.role.create({
    data: { code: `tp296-plain-${run}`, name: { en: 'Guide', ar: 'مرشد' } },
  });
  plainRoleId = plain.id;

  // A role with nothing on it, for the editor to change.
  const editable = await api.prisma.role.create({
    data: { code: `tp296-editable-${run}`, name: { en: 'Desk', ar: 'مكتب' } },
  });
  editableRoleId = editable.id;
});

afterAll(async () => {
  const mine = { endsWith: `${run}@example.invalid` };
  const staff = await api.prisma.staff.findMany({ where: { email: mine }, select: { id: true } });
  const ids = staff.map((row) => row.id);

  // Invites, challenges and sessions cascade from the staff row. The audit log and the outbox do
  // not — one is append-only by design and the other has no foreign key at all — so both are
  // cleared by subject as well as by address: the lock alert and the invite email are addressed
  // to different people, and `email-outbox.int-spec.ts` claims everything due by design.
  await api.prisma.outboxMessage.deleteMany({
    where: { OR: [{ toEmail: mine }, { subjectKind: 'staff', subjectId: { in: ids } }] },
  });
  await api.prisma.auditLog.deleteMany({
    where: { OR: [{ entityId: { in: ids } }, { entityId: editableRoleId }, { entityId: ownerRoleId }] },
  });
  await api.prisma.staff.deleteMany({ where: { email: mine } });
  await api.prisma.rolePermission.deleteMany({ where: { roleId: { in: [plainRoleId, editableRoleId] } } });
  await api.prisma.role.deleteMany({ where: { id: { in: [plainRoleId, editableRoleId] } } });
  await api.close();
});

/** A staff member who can sign in, written the way an accepted invitation leaves one. */
/**
 * One staff member with a second factor, already signed in on one device.
 *
 * The secret comes back because a second device needs it: `signInOn` is how a test gets two live
 * sessions for one person, which is the only way to claim that disabling ends **all** of them.
 */
async function signedIn(
  name: string,
  roleId: string,
): Promise<{ browser: Browser; id: string; email: string; secret: string }> {
  const secret = newTotpSecret();
  const email = addressFor(name);

  const row = await api.prisma.staff.create({
    data: {
      email,
      name: `Test ${name}`,
      passwordHash: await hashPassword(PASSWORD),
      roleId,
      status: 'active',
      twoFactorOn: true,
      totpSecretEncrypted: api.get(SecretBox).encrypt(secret),
    },
  });

  return { browser: await signInOn(email, secret), id: row.id, email, secret };
}

/**
 * Another device for somebody who already exists.
 *
 * `at` is why this takes a time at all. A code is spent the moment it is used (`lastTotpStep`), so
 * a second device signing in inside the same thirty seconds is refused by the replay guard — which
 * is correct, and makes "two devices" untestable without either a sleep or the next step's code.
 * The tolerance is one period, so the code a real authenticator would show half a minute later is
 * accepted now, and the test needs no wall clock.
 */
async function signInOn(email: string, secret: string, at?: Date): Promise<Browser> {
  const browser = api.browser();
  const started = await browser.call<{ challengeToken: string }>(SIGN_IN, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ email, password: PASSWORD }),
  });
  await browser.call(VERIFY, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({
      challengeToken: started.body.challengeToken,
      code: totpCodeFor(secret, at),
    }),
  });

  return browser;
}

/** The code a real authenticator would show one period from now. @see signInOn */
const nextPeriod = () => new Date(Date.now() + TOTP_PERIOD_SECONDS * 1000);

const post = <T>(browser: Browser, path: string, body?: unknown) =>
  browser.call<T>(path, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: body === undefined ? undefined : JSON.stringify(body),
  });

const patch = <T>(browser: Browser, path: string, body: unknown) =>
  browser.call<T>(path, {
    method: 'PATCH',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(body),
  });

const put = <T>(browser: Browser, path: string, body: unknown) =>
  browser.call<T>(path, {
    method: 'PUT',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(body),
  });

/** The token out of the invitation that was actually sent, which is the only place it exists. */
async function tokenFromTheEmail(staffId: string): Promise<string> {
  const message = await api.prisma.outboxMessage.findFirstOrThrow({
    where: { subjectKind: 'staff', subjectId: staffId, template: 'staff_invite' },
    orderBy: { createdAt: 'desc' },
  });
  const url = String((message.payload as Record<string, unknown>).url);

  return url.split('/').pop() ?? '';
}

describe('TP-72 the team and what each role reaches', () => {
  it('lists everybody with their role and its grid, and no secret of any kind', async () => {
    const owner = await signedIn('list-owner', ownerRoleId);

    const reply = await owner.browser.call<{
      staff: {
        id: string;
        email: string;
        status: string;
        levels: Record<string, number>;
        roleCode: string;
      }[];
    }>(STAFF);

    expect(reply.status).toBe(200);
    const me = reply.body.staff.find((row) => row.id === owner.id);
    expect(me).toMatchObject({ email: owner.email, status: 'active', roleCode: 'owner' });
    // `team: 3` is what this suite granted. The rest of the owner's grid is **not** asserted:
    // on a seeded machine the role already holds `settings.audit` and more, so pinning it would
    // be asserting against a seeded row — green in CI, red here (`TP-42`).
    expect(me?.levels.team).toBe(3);
    // The `#45` review's lesson: a DTO schema is documentation, not a serializer. The query is
    // what must not read these, so the proof is that the whole body has no trace of them.
    expect(JSON.stringify(reply.body)).not.toMatch(/argon2|totpSecret|passwordHash/u);
  });

  it('publishes what each section can be granted, read from the catalogue', async () => {
    const owner = await signedIn('roles-owner', ownerRoleId);

    const reply = await owner.browser.call<{
      roles: {
        id: string;
        code: string;
        system: boolean;
        levels: Record<string, number>;
        staffCount: number;
      }[];
      sections: { section: string; levels: number[] }[];
    }>(ROLES);

    expect(reply.status).toBe(200);
    expect(reply.body.sections).toHaveLength(16);
    // `team` has an action at each of the three levels. A section with nothing in the catalogue
    // yet is told it can be granted nothing, rather than offered three buttons that would store a
    // level the guard reads back as hidden — and that is asserted as the **property** rather than
    // against a named section, because the catalogue grows: `TP-55` gave `programmes` two
    // permissions and this test, written when fourteen sections had none, failed on the one it
    // happened to name.
    expect(reply.body.sections.find((entry) => entry.section === 'team')?.levels).toEqual([3, 2, 1]);

    const empty = reply.body.sections.filter((entry) => entry.levels.length === 0);

    expect(empty.length).toBeGreaterThan(0);
    for (const entry of empty) {
      expect(PERMISSION_CATALOG.filter((permission) => permission.section === entry.section)).toEqual([]);
    }

    expect(reply.body.roles.find((role) => role.code === 'owner')?.system).toBe(true);
  });

  it('refuses a role that does not reach the team section, the same way for every route', async () => {
    const guide = await signedIn('guide', plainRoleId);

    expect((await guide.browser.call(STAFF)).status).toBe(403);
    expect((await guide.browser.call(ROLES)).status).toBe(403);
    expect(
      (
        await post(guide.browser, `${STAFF}/invite`, {
          email: addressFor('x'),
          name: 'X Y',
          roleId: plainRoleId,
        })
      ).status,
    ).toBe(403);
  });

  it('refuses an anonymous caller before it refuses a permission', async () => {
    expect((await api.browser().call(STAFF)).status).toBe(401);
  });
});

describe('TP-72 an invitation sets a password and a second factor before first access', () => {
  it('creates the account invited, emails a link, and lets nobody sign in as it', async () => {
    const owner = await signedIn('inviter', ownerRoleId);
    const email = addressFor('invited');

    const invited = await post<{ staffId: string; email: string; expiresAt: string }>(
      owner.browser,
      `${STAFF}/invite`,
      { email, name: 'Mariam Adel', roleId: editableRoleId },
    );

    expect(invited.status).toBe(201);
    const row = await api.prisma.staff.findUniqueOrThrow({ where: { id: invited.body.staffId } });
    expect(row.status).toBe('invited');
    expect(row.twoFactorOn).toBe(false);
    // Nothing argon2 produces can match this, so no password signs in as an invited account.
    expect(row.passwordHash).toBe('!');

    const message = await api.prisma.outboxMessage.findFirstOrThrow({
      where: { subjectKind: 'staff', subjectId: invited.body.staffId },
    });
    expect(message.template).toBe('staff_invite');
    expect(message.toEmail).toBe(email);
    expect((message.payload as Record<string, unknown>).days).toBe(INVITE_DAYS);

    // The link is good; the account behind it still cannot be signed in to.
    const attempt = await post(api.browser(), SIGN_IN, { email, password: PASSWORD });
    expect(attempt.status).toBe(401);
  });

  it('refuses an address that is already on the team', async () => {
    const owner = await signedIn('dup-inviter', ownerRoleId);

    const reply = await post(owner.browser, `${STAFF}/invite`, {
      email: owner.email,
      name: 'Somebody Else',
      roleId: editableRoleId,
    });

    expect(reply.status).toBe(409);
    expect((reply.body as { code: string }).code).toBe('EMAIL_TAKEN');
  });

  it('hands the page a secret, stores nothing, and then signs in with what was chosen', async () => {
    const owner = await signedIn('flow-inviter', ownerRoleId);
    const email = addressFor('flow');
    const invited = await post<{ staffId: string }>(owner.browser, `${STAFF}/invite`, {
      email,
      name: 'Mariam Adel',
      roleId: editableRoleId,
    });
    const token = await tokenFromTheEmail(invited.body.staffId);

    const opened = await api
      .browser()
      .call<{ totpSecret: string; totpUri: string; email: string }>(invitePath(token));
    expect(opened.status).toBe(200);
    expect(opened.body.email).toBe(email);
    expect(opened.body.totpUri).toContain(`secret=${opened.body.totpSecret}`);
    // Minted for the page and written nowhere until a code proves it reached an app.
    expect(
      (await api.prisma.staff.findUniqueOrThrow({ where: { id: invited.body.staffId } })).totpSecretEncrypted,
    ).toBeNull();

    const accepted = await post(api.browser(), invitePath(token), {
      password: 'a brand new password',
      totpSecret: opened.body.totpSecret,
      code: totpCodeFor(opened.body.totpSecret),
    });
    expect(accepted.status).toBe(204);

    const row = await api.prisma.staff.findUniqueOrThrow({ where: { id: invited.body.staffId } });
    expect(row.status).toBe('active');
    expect(row.twoFactorOn).toBe(true);
    expect(row.totpSecretEncrypted).not.toBeNull();
    expect(api.get(SecretBox).decrypt(row.totpSecretEncrypted ?? '')).toBe(opened.body.totpSecret);

    // Criterion 2 end to end: the password and the code they chose are the ones that work.
    const browser = api.browser();
    const started = await post<{ next: string; challengeToken: string }>(browser, SIGN_IN, {
      email,
      password: 'a brand new password',
    });
    expect(started.body.next).toBe('verify');
    const verified = await post(browser, VERIFY, {
      challengeToken: started.body.challengeToken,
      code: totpCodeFor(opened.body.totpSecret),
    });
    expect(verified.status).toBe(200);
    expect((await browser.call(ME)).status).toBe(200);
  });

  it('refuses a wrong code and leaves the account invited', async () => {
    const owner = await signedIn('bad-code-inviter', ownerRoleId);
    const invited = await post<{ staffId: string }>(owner.browser, `${STAFF}/invite`, {
      email: addressFor('bad-code'),
      name: 'Mariam Adel',
      roleId: editableRoleId,
    });
    const token = await tokenFromTheEmail(invited.body.staffId);
    const opened = await api.browser().call<{ totpSecret: string }>(invitePath(token));

    const reply = await post(api.browser(), invitePath(token), {
      password: 'a brand new password',
      totpSecret: opened.body.totpSecret,
      code: '000000',
    });

    expect(reply.status).toBe(401);
    const row = await api.prisma.staff.findUniqueOrThrow({ where: { id: invited.body.staffId } });
    expect(row.status).toBe('invited');
    expect(row.passwordHash).toBe('!');
  });

  it('spends the link once, and says the same thing to every bad token', async () => {
    const owner = await signedIn('once-inviter', ownerRoleId);
    const invited = await post<{ staffId: string }>(owner.browser, `${STAFF}/invite`, {
      email: addressFor('once'),
      name: 'Mariam Adel',
      roleId: editableRoleId,
    });
    const token = await tokenFromTheEmail(invited.body.staffId);
    const opened = await api.browser().call<{ totpSecret: string }>(invitePath(token));

    const first = await post(api.browser(), invitePath(token), {
      password: 'a brand new password',
      totpSecret: opened.body.totpSecret,
      code: totpCodeFor(opened.body.totpSecret),
    });
    expect(first.status).toBe(204);

    const again = await api.browser().call(invitePath(token));
    const unknown = await api.browser().call(invitePath('a'.repeat(43)));

    expect(again.status).toBe(404);
    expect(unknown.status).toBe(404);
    // Indistinguishable, which is the whole reason there is one code: whoever holds a finished
    // link learns only that it is finished.
    expect((again.body as { code: string; title: string }).code).toBe('INVITE_INVALID');
    expect((again.body as { title: string }).title).toBe((unknown.body as { title: string }).title);
  });

  /**
   * Six acceptances in flight leave **one** active account, and that is all this proves.
   *
   * **It does not open the race, and saying it did would be the decorative concurrency test this
   * repository has now caught itself writing three times** (`TP-99`, `TP-101`, `TP-46`). Measured
   * both ways: with the one-time `updateMany` replaced by a read-then-write, one call still wins
   * out of six, because `hashPassword` runs **in front of** the transaction and argon2's latency
   * staggers the callers past each other — each transaction commits before the next one looks.
   * The window itself is pinned by the test below, at the level where it can be opened.
   */
  it('leaves one active account when six acceptances are in flight', async () => {
    const owner = await signedIn('race-inviter', ownerRoleId);
    const invited = await post<{ staffId: string }>(owner.browser, `${STAFF}/invite`, {
      email: addressFor('race'),
      name: 'Mariam Adel',
      roleId: editableRoleId,
    });
    const token = await tokenFromTheEmail(invited.body.staffId);
    const opened = await api.browser().call<{ totpSecret: string }>(invitePath(token));
    const body = {
      password: 'a brand new password',
      totpSecret: opened.body.totpSecret,
      code: totpCodeFor(opened.body.totpSecret),
    };

    const command = api.get(AcceptInviteCommand);
    const results = await Promise.allSettled(
      Array.from({ length: 6 }, () => command.accept({ token, ...body }, { ip: null })),
    );

    expect(results.filter((result) => result.status === 'fulfilled')).toHaveLength(1);
    expect((await api.prisma.staff.findUniqueOrThrow({ where: { id: invited.body.staffId } })).status).toBe(
      'active',
    );
  });

  /**
   * The guard itself: two **overlapping** transactions cannot both spend one invite.
   *
   * `UPDATE … WHERE accepted_at IS NULL` is what makes it one-time. The second transaction blocks
   * on the row lock and then **re-evaluates its own predicate** after the first commits, so it
   * updates nothing — which a read-then-write cannot do, because both would have read `null`
   * before either wrote. The barrier is what holds the first transaction open long enough for
   * the two to overlap at all, which the test above measured as the thing that does not happen
   * on its own.
   */
  it('spends an invite with a filtered update, so two overlapping transactions cannot both take it', async () => {
    const owner = await signedIn('lock-inviter', ownerRoleId);
    const invited = await post<{ staffId: string }>(owner.browser, `${STAFF}/invite`, {
      email: addressFor('lock'),
      name: 'Mariam Adel',
      roleId: editableRoleId,
    });
    const invite = await api.prisma.staffInvite.findFirstOrThrow({
      where: { staffId: invited.body.staffId },
      select: { id: true },
    });

    let release = (): void => undefined;
    const held = new Promise<void>((resolve) => {
      release = resolve;
    });

    const spend = (hold: boolean) =>
      api.prisma.$transaction(async (tx) => {
        const spent = await tx.staffInvite.updateMany({
          where: { id: invite.id, acceptedAt: null },
          data: { acceptedAt: new Date() },
        });
        if (hold) await held;
        return spent.count;
      });

    const first = spend(true);
    const second = spend(false);
    await new Promise((resolve) => setTimeout(resolve, 250));
    release();

    // **Exactly one of them, and never which one.** Nothing orders two transactions on a shared
    // pool, so the one that was asked to hold can be the one that gets there second — which is
    // how this read `[0, 1]` in a full run after passing on its own. One spends the invite and
    // the other updates nothing, whichever way round they arrive, and that is the guarantee the
    // filtered update makes; a read-then-write gives `[1, 1]`, which neither order can produce.
    expect((await Promise.all([first, second])).sort()).toEqual([0, 1]);
  });
});

describe('TP-72 changing what somebody is', () => {
  it('changes a role, and the new role is what the guard compares against', async () => {
    const owner = await signedIn('mover', ownerRoleId);
    const moved = await signedIn('moved', plainRoleId);

    expect((await moved.browser.call(STAFF)).status).toBe(403);

    const reply = await patch(owner.browser, `${STAFF}/${moved.id}`, { roleId: ownerRoleId });
    expect(reply.status).toBe(204);

    // Criterion 1, as a behaviour rather than as a field: the same cookie now reaches the route
    // it was refused, because the guard reads the grants the role holds.
    expect((await moved.browser.call(STAFF)).status).toBe(200);
  });

  it('refuses to hand out a role that reaches further than your own', async () => {
    // The hole writing this test found. `team.edit` is level 2, so somebody who can change a
    // colleague's role is not necessarily an owner — and with nothing comparing the two grids
    // they could put **themselves** on the owner role in one request.
    await put((await signedIn('setup', ownerRoleId)).browser, `${ROLES}/${editableRoleId}/permissions`, {
      levels: { team: 2 },
    });
    const manager = await signedIn('climber', editableRoleId);

    const promoteSelf = await patch(manager.browser, `${STAFF}/${manager.id}`, { roleId: ownerRoleId });
    const promoteAnother = await patch(
      manager.browser,
      `${STAFF}/${(await signedIn('climbed', plainRoleId)).id}`,
      { roleId: ownerRoleId },
    );

    expect(promoteSelf.status).toBe(403);
    expect(promoteAnother.status).toBe(403);
    expect((await api.prisma.staff.findUniqueOrThrow({ where: { id: manager.id } })).roleId).toBe(
      editableRoleId,
    );

    await put((await signedIn('teardown', ownerRoleId)).browser, `${ROLES}/${editableRoleId}/permissions`, {
      levels: {},
    });
  });

  it('lets somebody correct their own name', async () => {
    const owner = await signedIn('own-name', ownerRoleId);

    const reply = await patch(owner.browser, `${STAFF}/${owner.id}`, { name: 'Owner Corrected' });

    expect(reply.status).toBe(204);
    expect((await api.prisma.staff.findUniqueOrThrow({ where: { id: owner.id } })).name).toBe(
      'Owner Corrected',
    );
  });

  it('clears a lock, and refuses to use that to re-enable somebody who left', async () => {
    const owner = await signedIn('unlocker', ownerRoleId);
    const locked = await signedIn('locked', plainRoleId);
    await api.prisma.staff.update({
      where: { id: locked.id },
      data: { status: 'locked', failedSignIns: 5 },
    });

    expect((await patch(owner.browser, `${STAFF}/${locked.id}`, { unlock: true })).status).toBe(204);
    const cleared = await api.prisma.staff.findUniqueOrThrow({ where: { id: locked.id } });
    expect(cleared.status).toBe('active');
    expect(cleared.failedSignIns).toBe(0);

    await api.prisma.staff.update({ where: { id: locked.id }, data: { status: 'disabled' } });
    const refused = await patch(owner.browser, `${STAFF}/${locked.id}`, { unlock: true });
    expect(refused.status).toBe(422);
    expect((await api.prisma.staff.findUniqueOrThrow({ where: { id: locked.id } })).status).toBe('disabled');
  });

  it('is a 404 for an id nobody holds', async () => {
    const owner = await signedIn('missing', ownerRoleId);

    const reply = await patch(owner.browser, `${STAFF}/019396aa-0000-7000-8000-00000000dead`, {
      name: 'Nobody',
    });

    expect(reply.status).toBe(404);
  });
});

describe('TP-72 disabling somebody ends every session they hold', () => {
  it('signs out every device while they are all still holding their cookies', async () => {
    const owner = await signedIn('disabler', ownerRoleId);
    const leaving = await signedIn('leaving', plainRoleId);
    // Two devices, because the criterion says **all** their sessions: one proves nothing about
    // that, and a command that revoked only the newest would pass with a single browser.
    const laptop = await signInOn(leaving.email, leaving.secret, nextPeriod());

    expect((await leaving.browser.call(ME)).status).toBe(200);
    expect((await laptop.call(ME)).status).toBe(200);

    const reply = await post<{ sessionsEnded: number }>(owner.browser, `${STAFF}/${leaving.id}/disable`);

    expect(reply.status).toBe(201);
    expect(reply.body.sessionsEnded).toBe(2);
    // The criterion, and the only place it can be made: both browsers still have their cookies.
    expect(leaving.browser.holds('tp_staff')).toBe(true);
    expect(laptop.holds('tp_staff')).toBe(true);
    expect((await leaving.browser.call(ME)).status).toBe(401);
    expect((await laptop.call(ME)).status).toBe(401);
    expect(await api.prisma.staffSession.count({ where: { staffId: leaving.id, revokedAt: null } })).toBe(0);
  });

  it('keeps the row, so the audit log still names a real person', async () => {
    const owner = await signedIn('keeper', ownerRoleId);
    const leaving = await signedIn('kept', plainRoleId);

    await post(owner.browser, `${STAFF}/${leaving.id}/disable`);

    const row = await api.prisma.staff.findUniqueOrThrow({ where: { id: leaving.id } });
    expect(row.status).toBe('disabled');
    expect(row.name).toBe('Test kept');
    expect(
      await api.prisma.auditLog.count({ where: { entityId: leaving.id, action: 'staff.disable' } }),
    ).toBe(1);
  });

  it('refuses to disable yourself, or the last owner', async () => {
    const owner = await signedIn('last-owner', ownerRoleId);

    // 422, not 403: *"you cannot do that to your own account"* is about what was asked, while
    // *"only an owner can change an owner"* is about who is asking (`staffActionRefusal`).
    expect((await post(owner.browser, `${STAFF}/${owner.id}/disable`)).status).toBe(422);
    expect((await api.prisma.staff.findUniqueOrThrow({ where: { id: owner.id } })).status).toBe('active');
  });

  it('refuses an account that is already disabled', async () => {
    const owner = await signedIn('twice', ownerRoleId);
    const leaving = await signedIn('gone', plainRoleId);

    expect((await post(owner.browser, `${STAFF}/${leaving.id}/disable`)).status).toBe(201);
    expect((await post(owner.browser, `${STAFF}/${leaving.id}/disable`)).status).toBe(422);
  });
});

describe('TP-72 editing a role', () => {
  it('replaces the grid and records both sides of the change', async () => {
    const owner = await signedIn('grid-owner', ownerRoleId);
    const held = await signedIn('grid-holder', editableRoleId);

    expect((await held.browser.call(STAFF)).status).toBe(403);

    const reply = await put(owner.browser, `${ROLES}/${editableRoleId}/permissions`, {
      levels: { team: 1 },
    });
    expect(reply.status).toBe(204);

    expect((await held.browser.call(STAFF)).status).toBe(200);
    // View, not edit: the grid says 1, so inviting is still refused.
    expect(
      (
        await post(held.browser, `${STAFF}/invite`, {
          email: addressFor('nope'),
          name: 'No Body',
          roleId: editableRoleId,
        })
      ).status,
    ).toBe(403);

    const entry = await api.prisma.auditLog.findFirstOrThrow({
      where: { entityId: editableRoleId, action: 'role.permissions' },
      orderBy: { createdAt: 'desc' },
    });
    expect((entry.after as Record<string, unknown>).levels).toEqual({ team: 1 });

    // Replaced, not merged: taking the section away has to be expressible.
    expect((await put(owner.browser, `${ROLES}/${editableRoleId}/permissions`, { levels: {} })).status).toBe(
      204,
    );
    expect((await held.browser.call(STAFF)).status).toBe(403);
  });

  it('refuses a built-in role', async () => {
    const owner = await signedIn('system-editor', ownerRoleId);

    const reply = await put(owner.browser, `${ROLES}/${ownerRoleId}/permissions`, { levels: { team: 1 } });

    expect(reply.status).toBe(403);
  });

  it('refuses a level above the editor\u2019s own', async () => {
    const owner = await signedIn('ceiling-owner', ownerRoleId);
    // A role that can edit roles, but only reaches `settings` at view.
    await put(owner.browser, `${ROLES}/${editableRoleId}/permissions`, { levels: { team: 3, settings: 1 } });
    const editor = await signedIn('ceiling-editor', editableRoleId);
    const target = await api.prisma.role.create({
      data: { code: `tp296-target-${run}`, name: { en: 'Target', ar: 'هدف' } },
    });

    const reply = await put(editor.browser, `${ROLES}/${target.id}/permissions`, {
      levels: { settings: 3 },
    });

    expect(reply.status).toBe(403);
    expect(await api.prisma.rolePermission.count({ where: { roleId: target.id } })).toBe(0);

    await api.prisma.rolePermission.deleteMany({ where: { roleId: target.id } });
    await api.prisma.role.delete({ where: { id: target.id } });
  });

  it('is a 404 for a role nobody holds', async () => {
    const owner = await signedIn('role-missing', ownerRoleId);

    const reply = await put(owner.browser, `${ROLES}/019396aa-0000-7000-8000-00000000beef/permissions`, {
      levels: {},
    });

    expect(reply.status).toBe(404);
  });
});
