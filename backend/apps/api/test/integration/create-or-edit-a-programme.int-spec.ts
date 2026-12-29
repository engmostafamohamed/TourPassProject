import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import { newTotpSecret, totpCodeFor } from '../../src/modules/iam/index.js';
import { hashPassword, SecretBox } from '../../src/platform/crypto/index.js';
import { startApi, type Browser, type TestApi } from '../setup/test-app.js';

/**
 * `UC-S02` — a planner creates or edits a programme (`TP-55`, test `TP-325`).
 *
 * All three acceptance criteria need a real database, and the second needs **two requests**:
 *
 * 1. *the basics create a draft the website does not show* — which is a claim about what **two
 *    different portals** answer about one row, so the draft is created through
 *    `/api/v1/admin/programmes` and then asked of `/api/v1/website/programmes`, of its own public
 *    page and of the quote endpoint;
 * 2. *the second save gets a version conflict and nothing is overwritten* — two callers holding
 *    the same version, which no unit test can claim, and the half that matters is that the
 *    **first editor's values are still in the row** afterwards;
 * 3. *every save is recorded in the audit log* — read back out of the `jsonb` columns, with the
 *    before and the after.
 *
 * It builds everything it reads and deletes it afterwards (`TP-42`, `TP-459`). CI migrates an
 * empty database and never seeds one, so a suite that read a seeded programme would be green only
 * on the machine it was written on — and every save here writes an `audit_log` row, which
 * `view-the-audit-log.int-spec.ts` reads, so *a suite cleans up what it creates*.
 */

const ADMIN = '/api/v1/admin/programmes';
const SIGN_IN = '/api/v1/admin/auth/sign-in';
const VERIFY = '/api/v1/admin/auth/verify';

const PASSWORD = 'the nile is long';
const run = Date.now().toString(36);
const addressFor = (name: string): string => `tp325.${name}.${run}@example.invalid`;
const slugFor = (name: string): string => `tp325-${run}-${name}`;

/** The whole of the basics, as the editor's form sends them. */
const edits = (over: Record<string, unknown> = {}): Record<string, unknown> => ({
  version: 1,
  slug: slugFor('draft'),
  type: `tp325-${run}`,
  title: { en: 'Luxor and Aswan', ar: 'الأقصر وأسوان' },
  blurb: { en: 'Five days along the Nile.', ar: 'خمسة أيام على ضفاف النيل.' },
  highlights: { en: ['Karnak at dawn'], ar: ['الكرنك عند الفجر'] },
  includes: { en: ['Four nights'], ar: ['أربع ليالٍ'] },
  excludes: { en: ['Flights'], ar: ['الطيران'] },
  days: 5,
  nights: 4,
  basePriceMinor: 69000,
  depositPct: 20,
  balanceDueDays: 14,
  reminderDays: 3,
  featured: false,
  category: 'standard',
  cities: [],
  ...over,
});

let api: TestApi;
let planner: Browser;
let viewer: Browser;
let typeCode: string;
let plannerRoleId: string;
let viewerRoleId: string;

beforeAll(async () => {
  api = await startApi();

  for (const code of ['programmes.view', 'programmes.edit'] as const) {
    await api.prisma.permission.upsert({
      where: { code },
      update: {},
      create: { code, module: 'catalog' },
    });
  }

  typeCode = `tp325-${run}`;
  await api.prisma.programmeType.create({
    data: { code: typeCode, name: { en: 'Planner package', ar: 'باقة المخطط' } },
  });

  // Edit, which is what a planner and a content editor hold in the prototype's own grid.
  const canEdit = await api.prisma.role.create({
    data: { code: `tp325-planner-${run}`, name: { en: 'Planner', ar: 'مخطط' } },
  });
  plannerRoleId = canEdit.id;
  for (const code of ['programmes.view', 'programmes.edit'] as const) {
    await api.prisma.rolePermission.create({
      data: { roleId: plannerRoleId, permissionCode: code, level: code.endsWith('view') ? 'view' : 'edit' },
    });
  }

  // View only, which is what the viewer role holds. The 403 on a save is this role's whole point.
  const canView = await api.prisma.role.create({
    data: { code: `tp325-viewer-${run}`, name: { en: 'Viewer', ar: 'مشاهد' } },
  });
  viewerRoleId = canView.id;
  await api.prisma.rolePermission.create({
    data: { roleId: viewerRoleId, permissionCode: 'programmes.view', level: 'view' },
  });

  planner = await staff('planner', plannerRoleId);
  viewer = await staff('viewer', viewerRoleId);
});

afterAll(async () => {
  // In dependency order, and the audit rows first: `audit_log` has no foreign key to the thing it
  // describes on purpose, so nothing is cleared for us.
  const mine = await api.prisma.programme.findMany({
    where: { slug: { startsWith: `tp325-${run}-` } },
    select: { id: true },
  });
  const ids = mine.map((row) => row.id);

  await api.prisma.auditLog.deleteMany({ where: { entityId: { in: ids } } });
  await api.prisma.programmeCity.deleteMany({ where: { programmeId: { in: ids } } });
  await api.prisma.programme.deleteMany({ where: { id: { in: ids } } });
  await api.prisma.programmeType.deleteMany({ where: { code: typeCode } });

  const addresses = { endsWith: `${run}@example.invalid` };
  const team = await api.prisma.staff.findMany({ where: { email: addresses }, select: { id: true } });
  // A sign-in writes its own audit row (`TP-54`), about the staff member rather than a programme.
  await api.prisma.auditLog.deleteMany({ where: { entityId: { in: team.map((row) => row.id) } } });
  await api.prisma.staff.deleteMany({ where: { email: addresses } });
  await api.prisma.rolePermission.deleteMany({
    where: { roleId: { in: [plannerRoleId, viewerRoleId] } },
  });
  await api.prisma.role.deleteMany({ where: { id: { in: [plannerRoleId, viewerRoleId] } } });
  await api.close();
});

describe('TP-55 criterion 1: the basics make a draft the website does not show', () => {
  it('TP-55 creates it draft, and the website does not list it, serve it or quote it', async () => {
    const slug = slugFor('invisible');
    const created = await planner.call<{ id: string; slug: string; version: number }>(ADMIN, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ slug, type: typeCode, title: { en: 'A quiet draft', ar: '' } }),
    });

    expect(created.status).toBe(201);
    expect(created.body.slug).toBe(slug);
    expect(created.body.version).toBe(1);

    // The back office can see it, which is why these queries exist at all.
    const mine = await planner.call<{ status: string; liveOnSite: boolean; basePriceMinor: number }>(
      `${ADMIN}/${created.body.id}`,
    );

    expect(mine.status).toBe(200);
    expect(mine.body.status).toBe('draft');
    expect(mine.body.liveOnSite).toBe(false);
    // Nothing but the title was asked for, so the price is nought until somebody sets one.
    expect(mine.body.basePriceMinor).toBe(0);

    // And the website cannot, three ways. Anonymous: the site fetches these on the server with no
    // cookie at all, so the browser here is a fresh one.
    const visitor = api.browser();
    const listed = await visitor.call<{ items: { slug: string }[] }>('/api/v1/website/programmes?limit=60');

    expect(listed.status).toBe(200);
    expect(listed.body.items.map((item) => item.slug)).not.toContain(slug);

    const page = await visitor.call(`/api/v1/website/programmes/${slug}`);
    expect(page.status).toBe(404);

    // The one that would cost money: a draft nobody can see but anybody can be quoted.
    const quote = await visitor.call(`/api/v1/website/programmes/${slug}/quote?date=2027-03-01&adults=2`);
    expect(quote.status).toBe(404);
  });

  it('TP-55 asks a draft for its English title and nothing else', async () => {
    const refused = await planner.call<{ code: string; details: { fields: { path: string }[] } }>(ADMIN, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ slug: slugFor('nameless'), type: typeCode, title: { en: '', ar: 'اسم' } }),
    });

    expect(refused.status).toBe(422);
    expect(refused.body.details.fields[0]?.path).toBe('title.en');
  });

  it('TP-55 refuses a web address another programme already uses', async () => {
    const slug = slugFor('taken');
    const body = JSON.stringify({ slug, type: typeCode, title: { en: 'First', ar: '' } });
    const headers = { 'content-type': 'application/json' };

    expect((await planner.call(ADMIN, { method: 'POST', headers, body })).status).toBe(201);

    const second = await planner.call<{
      code: string;
      details: { fields: { path: string; reason: string }[] };
    }>(ADMIN, {
      method: 'POST',
      headers,
      body: JSON.stringify({ slug, type: typeCode, title: { en: 'Second', ar: '' } }),
    });

    expect(second.status).toBe(409);
    expect(second.body.code).toBe('SLUG_TAKEN');
    expect(second.body.details.fields[0]).toMatchObject({ path: 'slug', reason: 'taken' });
  });
});

describe('TP-55 criterion 2: the second save is refused and nothing is overwritten', () => {
  it('TP-55 saves, moves the version on, and refuses a save carrying the old one', async () => {
    const id = await draft('conflict');

    const first = await save(
      id,
      edits({ version: 1, slug: slugFor('conflict'), title: { en: 'Mine', ar: 'لي' } }),
    );

    expect(first.status).toBe(200);
    expect(first.body).toMatchObject({ version: 2 });

    // The same version again: this is the second editor, whose form was loaded before the save
    // above. It is refused rather than made to wait — their form describes a programme that no
    // longer exists in that shape.
    const second = await save(
      id,
      edits({ version: 1, slug: slugFor('conflict'), title: { en: 'Theirs', ar: 'لهم' } }),
    );

    expect(second.status).toBe(409);
    expect(second.body).toMatchObject({ code: 'VERSION_CONFLICT' });
    expect(second.body.details).toMatchObject({ sentVersion: 1, currentVersion: 2 });

    // The half of the criterion that says *nothing is overwritten*. A command that compared the
    // version and then wrote anyway would pass every assertion above and fail this one.
    const now = await planner.call<{ title: { en: string }; version: number }>(`${ADMIN}/${id}`);

    expect(now.body.title.en).toBe('Mine');
    expect(now.body.version).toBe(2);

    // And the second editor can carry on from what is there, which is the point of sending the
    // current version back with the refusal.
    const retried = await save(
      id,
      edits({ version: 2, slug: slugFor('conflict'), title: { en: 'Theirs', ar: 'لهم' } }),
    );

    expect(retried.status).toBe(200);
    expect(retried.body).toMatchObject({ version: 3 });
  });

  it('TP-55 refuses two simultaneous saves of the same version, and exactly one wins', async () => {
    const id = await draft('race');
    const body = (title: string): Record<string, unknown> =>
      edits({ version: 1, slug: slugFor('race'), title: { en: title, ar: '' } });

    const [a, b] = await Promise.all([save(id, body('A')), save(id, body('B'))]);
    const statuses = [a.status, b.status].sort((x, y) => x - y);

    // Which one wins is not ours to pin — nothing orders two transactions on a shared pool — but
    // that exactly one does is the entire guarantee. A read-then-write version check gives
    // `[200, 200]`, which neither order can produce.
    expect(statuses).toEqual([200, 409]);

    const now = await planner.call<{ version: number }>(`${ADMIN}/${id}`);
    expect(now.body.version).toBe(2);
  });

  it('TP-55 refuses a save with a length that contradicts itself', async () => {
    const id = await draft('length');
    const refused = await save(id, edits({ version: 1, slug: slugFor('length'), days: 5, nights: 9 }));

    expect(refused.status).toBe(422);
    expect(refused.body.details).toMatchObject({ fields: [{ path: 'nights', reason: 'not_a_length' }] });
  });

  it('TP-55 answers 404 for a programme that does not exist', async () => {
    const refused = await save(crypto.randomUUID(), edits({ slug: slugFor('nowhere') }));

    expect(refused.status).toBe(404);
  });
});

describe('TP-55 criterion 3: every save is in the audit log, with both sides', () => {
  it('TP-55 records the creation with no before, and the save with what the row held', async () => {
    const id = await draft('audited');

    await save(id, edits({ version: 1, slug: slugFor('audited'), title: { en: 'Renamed', ar: 'مُعاد' } }));

    const rows = await api.prisma.auditLog.findMany({
      where: { entityId: id },
      orderBy: { createdAt: 'asc' },
    });

    expect(rows.map((row) => row.action)).toEqual(['programme.create', 'programme.update']);

    const [creation, update] = rows;

    expect(creation?.entity).toBe('programme');
    expect(creation?.actorType).toBe('staff');
    // Nothing was there, which is a fact about a creation rather than a gap.
    expect(creation?.before).toBeNull();
    expect(creation?.after).toMatchObject({ status: 'draft', slug: slugFor('audited') });

    // The before is what makes criterion 2's "nothing is overwritten" checkable by a person
    // reading the log, which is the reason this is recorded in the command and not by the
    // interceptor — an interceptor runs outside the handler and has only the request body.
    expect(update?.before).toMatchObject({ title: { en: 'A draft to audit' } });
    expect(update?.after).toMatchObject({ title: { en: 'Renamed' }, basePriceMinor: 69000 });
    expect(update?.ip).not.toBeNull();
  });

  it('TP-55 writes no audit row for a save that was refused', async () => {
    const id = await draft('refused');
    const before = await api.prisma.auditLog.count({ where: { entityId: id } });

    expect((await save(id, edits({ version: 99, slug: slugFor('refused') }))).status).toBe(409);

    // A log full of attempts is a log nobody can read for changes, and a refused save changed
    // nothing — the whole transaction rolled back, the audit row with it (`D36`).
    expect(await api.prisma.auditLog.count({ where: { entityId: id } })).toBe(before);
  });
});

describe('TP-55 who may do it', () => {
  it('TP-55 lets a view-only role read the list and refuses it a save', async () => {
    const id = await draft('permission');

    expect((await viewer.call(ADMIN)).status).toBe(200);
    expect((await viewer.call(`${ADMIN}/${id}`)).status).toBe(200);

    const refused = await viewer.call(`${ADMIN}/${id}`, {
      method: 'PATCH',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(edits({ version: 1, slug: slugFor('permission') })),
    });

    expect(refused.status).toBe(403);

    const creating = await viewer.call(ADMIN, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ slug: slugFor('nope'), type: typeCode, title: { en: 'No', ar: '' } }),
    });

    expect(creating.status).toBe(403);
  });

  it('TP-55 answers 401 to somebody with no session', async () => {
    const anonymous = api.browser();

    expect((await anonymous.call(ADMIN)).status).toBe(401);
    expect(
      (
        await anonymous.call(ADMIN, {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify({ slug: slugFor('anon'), type: typeCode, title: { en: 'No', ar: '' } }),
        })
      ).status,
    ).toBe(401);
  });
});

describe('TP-55 the kinds the editor offers', () => {
  it('TP-55 answers every kind by code, with its name in both languages', async () => {
    const kinds = await planner.call<{ types: { code: string; name: { en: string; ar: string } }[] }>(
      `${ADMIN}/types`,
    );

    expect(kinds.status).toBe(200);

    const mine = kinds.body.types.find((type) => type.code === typeCode);

    // The name is what a form shows and the code is what a save sends. Both travel, because the
    // alternative is writing the three codes and their two names into the browser — which is the
    // same list twice, and the one in the browser cannot learn about a fourth kind.
    expect(mine?.name).toEqual({ en: 'Planner package', ar: 'باقة المخطط' });
    expect(kinds.body.types.map((type) => type.code)).toEqual(
      [...kinds.body.types.map((type) => type.code)].sort(),
    );
  });

  /**
   * `types` is a literal and `:id` is a uuid, and the literal route is declared first — below it,
   * this address would reach the parameter route and be refused as "no such programme".
   */
  it('TP-55 does not read `types` as a programme id', async () => {
    expect((await planner.call(`${ADMIN}/types`)).status).toBe(200);
    expect((await planner.call(`${ADMIN}/not-a-uuid`)).status).toBe(422);
  });

  it('TP-55 answers 401 to somebody with no session', async () => {
    expect((await api.browser().call(`${ADMIN}/types`)).status).toBe(401);
  });
});

describe('TP-55 the list the editor works from', () => {
  it('TP-55 lists a draft the website does not, with the version the save needs', async () => {
    const id = await draft('listed');
    const listed = await planner.call<{
      programmes: { id: string; status: string; liveOnSite: boolean; version: number }[];
    }>(ADMIN);

    expect(listed.status).toBe(200);

    const mine = listed.body.programmes.find((row) => row.id === id);

    expect(mine).toMatchObject({ status: 'draft', liveOnSite: false, version: 1 });
  });
});

/** A draft to edit, created through the real endpoint so its version is the real one. */
async function draft(name: string): Promise<string> {
  const created = await planner.call<{ id: string }>(ADMIN, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({
      slug: slugFor(name),
      type: typeCode,
      title: { en: 'A draft to audit', ar: '' },
    }),
  });

  if (created.status !== 201) throw new Error(`Could not create a draft: ${created.status}`);

  return created.body.id;
}

/** A save, with whatever the caller wants in the body. */
async function save(
  id: string,
  body: Record<string, unknown>,
): Promise<{ status: number; body: { code?: string; version?: number; details?: unknown } }> {
  return planner.call(`${ADMIN}/${id}`, {
    method: 'PATCH',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(body),
  });
}

/** A staff member who can sign in, written the way an accepted invitation leaves one. */
async function staff(name: string, roleId: string): Promise<Browser> {
  const secret = newTotpSecret();
  const email = addressFor(name);

  await api.prisma.staff.create({
    data: {
      email,
      name: `Test ${name} ${run}`,
      passwordHash: await hashPassword(PASSWORD),
      roleId,
      status: 'active',
      twoFactorOn: true,
      totpSecretEncrypted: api.get(SecretBox).encrypt(secret),
    },
  });

  const browser = api.browser();
  const started = await browser.call<{ challengeToken: string }>(SIGN_IN, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ email, password: PASSWORD }),
  });
  await browser.call(VERIFY, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ challengeToken: started.body.challengeToken, code: totpCodeFor(secret) }),
  });

  return browser;
}
