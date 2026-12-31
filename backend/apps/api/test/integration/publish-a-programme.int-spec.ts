import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import { newTotpSecret, totpCodeFor } from '../../src/modules/iam/index.js';
import { hashPassword, SecretBox } from '../../src/platform/crypto/index.js';
import { startApi, type Browser, type TestApi } from '../setup/test-app.js';

/**
 * `UC-S06` — a manager publishes or schedules a programme (`TP-59`, test `TP-329`).
 *
 * Four criteria, and every one of them is a claim about rows:
 *
 * 1. *the checklist is incomplete, so publishing is blocked and the missing items are listed* —
 *    a bare draft is refused with **the whole list**, each item carrying the tab that fixes it,
 *    and nothing at all is written: no status change, no revision, no audit row.
 * 2. *I publish now, so the website shows the new version* — asked of the **website's own public
 *    route**, which 404s on the draft and answers 200 on the same slug a moment later with
 *    nothing restarted. That is the only way to make that claim.
 * 3. *I schedule a time, so a job publishes it then* — the programme becomes `scheduled`, the
 *    website still refuses it, and once the moment has passed the **same public route answers
 *    it with no job having run**, because `visibleToVisitorsWhere` already reads the time.
 *    `UC-J04` (`TP-79`) is the job that flips the status; this is the half that is already true.
 * 4. *every publish saves a full revision* — one row per publish, at the version it produced,
 *    carrying who asked and a snapshot with the content in it.
 *
 * It builds everything it reads and deletes it afterwards (`TP-42`, `TP-459`): CI migrates an
 * empty database and never seeds one.
 */

const ADMIN = '/api/v1/admin/programmes';
const SITE = '/api/v1/website/programmes';
const SIGN_IN = '/api/v1/admin/auth/sign-in';
const VERIFY = '/api/v1/admin/auth/verify';

const PASSWORD = 'the nile is long';
const run = Date.now().toString(36);
const addressFor = (name: string): string => `tp329.${name}.${run}@example.invalid`;

interface Gap {
  key: string;
  tab: string;
  message: string;
}

interface Refusal {
  code: string;
  details: { checklist?: Gap[]; fields?: { path: string; reason: string }[]; currentVersion?: number };
}

interface Published {
  status: string;
  publishAt: string | null;
  version: number;
  revisionVersion: number;
}

let api: TestApi;
let manager: Browser;
let editor: Browser;
let managerId: string;
let managerRoleId: string;
let editorRoleId: string;
let typeCode: string;
let mediaId: string;
let cityId: string;
let dayTypeWasThere = false;

beforeAll(async () => {
  api = await startApi();

  for (const code of ['programmes.view', 'programmes.edit', 'programmes.publish'] as const) {
    await api.prisma.permission.upsert({ where: { code }, update: {}, create: { code, module: 'catalog' } });
  }

  typeCode = `tp329-${run}`;
  await api.prisma.programmeType.create({
    data: { code: typeCode, name: { en: 'Publishable package', ar: 'باقة قابلة للنشر' } },
  });

  // The day-trip item keys off the **code** `day`, because the kinds are rows and not an enum
  // (`TP-33`), so this suite needs that row to exist. A seeded database has it and CI does not,
  // so it is upserted and put back only if this suite is the one that made it.
  dayTypeWasThere = (await api.prisma.programmeType.count({ where: { code: 'day' } })) > 0;
  await api.prisma.programmeType.upsert({
    where: { code: 'day' },
    update: {},
    create: { code: 'day', name: { en: 'Day trip', ar: 'رحلة يوم' } },
  });

  const canPublish = await api.prisma.role.create({
    data: { code: `tp329-manager-${run}`, name: { en: 'Manager', ar: 'مدير' } },
  });
  managerRoleId = canPublish.id;
  for (const [code, level] of [
    ['programmes.view', 'view'],
    ['programmes.edit', 'edit'],
    ['programmes.publish', 'full'],
  ] as const) {
    await api.prisma.rolePermission.create({ data: { roleId: managerRoleId, permissionCode: code, level } });
  }

  // The other half of `D73` ruling 1: somebody who may write a programme and may not decide it
  // goes live. A content editor holds `programmes: 2` in the prototype's own grid.
  const canEdit = await api.prisma.role.create({
    data: { code: `tp329-editor-${run}`, name: { en: 'Content editor', ar: 'محرر' } },
  });
  editorRoleId = canEdit.id;
  for (const [code, level] of [
    ['programmes.view', 'view'],
    ['programmes.edit', 'edit'],
  ] as const) {
    await api.prisma.rolePermission.create({ data: { roleId: editorRoleId, permissionCode: code, level } });
  }

  manager = await staff('manager', managerRoleId);
  editor = await staff('editor', editorRoleId);

  const signer = await api.prisma.staff.findFirstOrThrow({
    where: { email: addressFor('manager') },
    select: { id: true },
  });
  managerId = signer.id;

  // A photograph, so a complete programme can have one. No bucket is needed: the gallery is a
  // `programme_media` row pointing at a `media_assets` row, and the bytes are somebody else's
  // problem (`TP-56`).
  const media = await api.prisma.mediaAsset.create({
    data: {
      storageKey: `catalog/programmes/tp329-${run}.jpg`,
      mime: 'image/jpeg',
      bytes: 64_000,
      width: 1000,
      height: 746,
      alt: { en: 'The temple at dawn', ar: 'المعبد عند الفجر' },
      visibility: 'public',
    },
    select: { id: true },
  });
  mediaId = media.id;

  const city = await api.prisma.city.upsert({
    where: { slug: `tp329-city-${run}` },
    update: {},
    create: { slug: `tp329-city-${run}`, name: { en: 'Luxor', ar: 'الأقصر' } },
    select: { id: true },
  });
  cityId = city.id;
});

afterAll(async () => {
  // By the slug, not by the kind: this suite publishes a day trip through the shared `day` type
  // and a package through its own, so the kind is not what its rows have in common.
  const programmes = await api.prisma.programme.findMany({
    where: { slug: { startsWith: `tp329-${run}` } },
    select: { id: true },
  });
  const ids = programmes.map((row) => row.id);

  // Revisions cascade from the programme and the audit log deliberately does not, so the log is
  // cleared by **actor**: that catches a row whose entity is something this suite never named
  // (`TP-57` left eleven behind by deleting on the entity id alone).
  await api.prisma.programmeRevision.deleteMany({ where: { programmeId: { in: ids } } });
  await api.prisma.programmeMedia.deleteMany({ where: { programmeId: { in: ids } } });
  await api.prisma.programmeCity.deleteMany({ where: { programmeId: { in: ids } } });
  await api.prisma.programmeDay.deleteMany({ where: { programmeId: { in: ids } } });
  await api.prisma.schedule.deleteMany({ where: { programmeId: { in: ids } } });
  await api.prisma.programme.deleteMany({ where: { id: { in: ids } } });
  await api.prisma.programmeType.deleteMany({ where: { code: typeCode } });
  if (!dayTypeWasThere) await api.prisma.programmeType.deleteMany({ where: { code: 'day' } });
  await api.prisma.mediaAsset.deleteMany({ where: { id: mediaId } });
  await api.prisma.city.deleteMany({ where: { slug: `tp329-city-${run}` } });

  const addresses = { endsWith: `${run}@example.invalid` };
  const team = await api.prisma.staff.findMany({ where: { email: addresses }, select: { id: true } });
  const actors = team.map((row) => row.id);
  await api.prisma.auditLog.deleteMany({ where: { actorId: { in: actors } } });
  await api.prisma.staff.deleteMany({ where: { email: addresses } });
  await api.prisma.rolePermission.deleteMany({ where: { roleId: { in: [managerRoleId, editorRoleId] } } });
  await api.prisma.role.deleteMany({ where: { id: { in: [managerRoleId, editorRoleId] } } });
  await api.close();
});

describe('TP-59 criterion 1: an unfinished programme is refused with the list', () => {
  it('TP-59 lists every gap, each with the tab that fixes it, and writes nothing', async () => {
    const bare = await programme('bare', { complete: false });

    const refused = await manager.call<Refusal>(
      `${ADMIN}/${bare.id}/publish`,
      body({ version: bare.version, when: null, reason: null }),
    );

    expect(refused.status).toBe(409);
    expect(refused.body.code).toBe('PROGRAMME_NOT_READY');

    const gaps = refused.body.details.checklist ?? [];

    // Every one of the nine, not merely the first: the screen lists them all and a refusal that
    // named one would send a manager round the editor nine times.
    expect(gaps.map((gap) => gap.key).sort()).toEqual(
      ['blurbAr', 'blurbEn', 'cities', 'itinerary', 'photo', 'price', 'schedule', 'titleAr'].sort(),
    );

    // The tab is what makes the list actionable (`UC-S07`), and a sentence is what makes it
    // readable — neither is a field path.
    for (const gap of gaps) {
      expect(['basics', 'days', 'photos', 'policies', 'dates', 'price'], gap.key).toContain(gap.tab);
      expect(gap.message, gap.key).toMatch(/[a-z] [a-z]/u);
    }

    // And nothing happened at all.
    const after = await api.prisma.programme.findUniqueOrThrow({
      where: { id: bare.id },
      select: { status: true, version: true, publishAt: true },
    });
    expect(after).toEqual({ status: 'draft', version: bare.version, publishAt: null });
    expect(await api.prisma.programmeRevision.count({ where: { programmeId: bare.id } })).toBe(0);
    expect(await api.prisma.auditLog.count({ where: { entityId: bare.id } })).toBe(0);
  });

  it('TP-59 asks a day trip for a meeting point and a package not at all', async () => {
    // The one item that depends on the kind, ported from `peXErrors`. A day trip has no hotel to
    // be collected from, so where to meet is the whole arrangement.
    const dayTrip = await programme('daytrip', { complete: true, type: 'day', meeting: false });

    const refused = await manager.call<Refusal>(
      `${ADMIN}/${dayTrip.id}/publish`,
      body({ version: dayTrip.version, when: null, reason: null }),
    );

    expect(refused.status).toBe(409);
    expect((refused.body.details.checklist ?? []).map((gap) => gap.key)).toEqual(['meetingPoint']);

    const packaged = await programme('package-no-meeting', { complete: true, meeting: false });
    const allowed = await manager.call<Published>(
      `${ADMIN}/${packaged.id}/publish`,
      body({ version: packaged.version, when: null, reason: null }),
    );

    expect(allowed.status).toBe(200);
  });
});

describe('TP-59 criterion 2: publishing now puts it on the website', () => {
  it('TP-59 goes from a 404 on the public route to a 200, with nothing restarted', async () => {
    const ready = await programme('live', { complete: true });

    const before = await api.browser().call(`${SITE}/${ready.slug}`);
    expect(before.status).toBe(404);

    const published = await manager.call<Published>(
      `${ADMIN}/${ready.id}/publish`,
      body({ version: ready.version, when: null, reason: 'Ready for the season.' }),
    );

    expect(published.status).toBe(200);
    expect(published.body.status).toBe('published');
    expect(published.body.publishAt).toBeNull();
    expect(published.body.version).toBe(ready.version + 1);

    const after = await api.browser().call(`${SITE}/${ready.slug}`);
    expect(after.status).toBe(200);
  });

  it('TP-59 records the publish in the audit log, with both sides', async () => {
    const ready = await programme('audited', { complete: true });

    await manager.call(
      `${ADMIN}/${ready.id}/publish`,
      body({ version: ready.version, when: null, reason: null }),
    );

    const rows = await api.prisma.auditLog.findMany({
      where: { entityId: ready.id },
      select: { action: true, actorId: true, before: true, after: true, ip: true },
    });

    expect(rows).toHaveLength(1);
    expect(rows[0]?.action).toBe('programme.publish');
    expect(rows[0]?.actorId).toBe(managerId);
    expect(rows[0]?.before).toMatchObject({ status: 'draft' });
    expect(rows[0]?.after).toMatchObject({ status: 'published' });
    expect(rows[0]?.ip).not.toBeNull();
  });
});

describe('TP-59 criterion 3: scheduling waits for its time', () => {
  it('TP-59 holds it back until the moment, then needs no job to be visible', async () => {
    const ready = await programme('scheduled', { complete: true });
    const when = new Date(Date.now() + 60 * 60 * 1000).toISOString();

    const scheduled = await manager.call<Published>(
      `${ADMIN}/${ready.id}/publish`,
      body({ version: ready.version, when, reason: null }),
    );

    expect(scheduled.status).toBe(200);
    expect(scheduled.body.status).toBe('scheduled');
    expect(scheduled.body.publishAt).toBe(when);

    // Still not live, which is the whole of "scheduled".
    expect((await api.browser().call(`${SITE}/${ready.slug}`)).status).toBe(404);

    // And the admin can see when it will be, which is what the panel puts back in its control.
    const read = await manager.call<{ publishAt: string | null; status: string }>(`${ADMIN}/${ready.id}`);
    expect(read.body.status).toBe('scheduled');
    expect(read.body.publishAt).toBe(when);

    // Moving the moment into the past makes the same public route answer it, with no job having
    // run: `visibleToVisitorsWhere` reads the time, so `UC-J04` tidies the status rather than
    // being what makes it visible.
    await api.prisma.programme.update({
      where: { id: ready.id },
      data: { publishAt: new Date(Date.now() - 60_000) },
    });
    expect((await api.browser().call(`${SITE}/${ready.slug}`)).status).toBe(200);
  });

  it('TP-59 refuses a time that has already passed, naming the control', async () => {
    const ready = await programme('past', { complete: true });

    const refused = await manager.call<Refusal>(
      `${ADMIN}/${ready.id}/publish`,
      body({
        version: ready.version,
        when: new Date(Date.now() - 60_000).toISOString(),
        reason: null,
      }),
    );

    expect(refused.status).toBe(422);
    expect(refused.body.code).toBe('VALIDATION_FAILED');
    expect(refused.body.details.fields?.[0]).toMatchObject({ path: 'publishAt', reason: 'in_the_past' });

    // Refused before anything was read, let alone written.
    const after = await api.prisma.programme.findUniqueOrThrow({
      where: { id: ready.id },
      select: { status: true },
    });
    expect(after.status).toBe('draft');
  });
});

describe('TP-59 criterion 4: every publish saves a full revision', () => {
  it('TP-59 writes one revision per publish, at its own version, with who asked', async () => {
    const ready = await programme('revised', { complete: true });

    const first = await manager.call<Published>(
      `${ADMIN}/${ready.id}/publish`,
      body({ version: ready.version, when: null, reason: 'First time out.' }),
    );
    expect(first.status).toBe(200);

    // Re-publishing an already-published programme is what a manager does after editing a live
    // page, so it is allowed and it writes a second revision.
    const second = await manager.call<Published>(
      `${ADMIN}/${ready.id}/publish`,
      body({ version: first.body.version, when: null, reason: null }),
    );
    expect(second.status).toBe(200);

    const revisions = await api.prisma.programmeRevision.findMany({
      where: { programmeId: ready.id },
      orderBy: { version: 'asc' },
      select: { version: true, staffId: true, reason: true, snapshot: true },
    });

    expect(revisions.map((row) => row.version)).toEqual([
      first.body.revisionVersion,
      second.body.revisionVersion,
    ]);
    expect(revisions.map((row) => row.staffId)).toEqual([managerId, managerId]);
    expect(revisions.map((row) => row.reason)).toEqual(['First time out.', null]);

    // The snapshot holds the content, by the slug and the code rather than by ids, and holds
    // none of what a restore must not put back (`programme-snapshot.ts`).
    const snapshot = revisions[0]?.snapshot as Record<string, unknown>;
    expect(snapshot['type']).toBe(typeCode);
    expect(snapshot['cities']).toEqual([`tp329-city-${run}`]);
    expect(snapshot['basePriceMinor']).toBe(100_000);
    expect(snapshot['itinerary'] as unknown[]).toHaveLength(1);
    expect((snapshot['photos'] as { storageKey: string }[])[0]?.storageKey).toContain('tp329');
    for (const forbidden of ['slug', 'status', 'version', 'publishAt']) {
      expect(snapshot, forbidden).not.toHaveProperty(forbidden);
    }
  });
});

describe('TP-59 who may publish, and what is refused', () => {
  it('TP-59 refuses somebody who may edit the programme but not publish it', async () => {
    const ready = await programme('permission', { complete: true });

    // The same person can read it and save it — they simply may not decide it goes live.
    expect((await editor.call(`${ADMIN}/${ready.id}`)).status).toBe(200);

    const refused = await editor.call(
      `${ADMIN}/${ready.id}/publish`,
      body({ version: ready.version, when: null, reason: null }),
    );
    expect(refused.status).toBe(403);

    expect(
      (
        await api
          .browser()
          .call(`${ADMIN}/${ready.id}/publish`, body({ version: ready.version, when: null, reason: null }))
      ).status,
    ).toBe(401);

    // Nothing was written by either of them.
    expect(await api.prisma.programmeRevision.count({ where: { programmeId: ready.id } })).toBe(0);
  });

  it('TP-59 refuses a stale version with both numbers and writes nothing', async () => {
    const ready = await programme('conflict', { complete: true });

    const first = await manager.call<Published>(
      `${ADMIN}/${ready.id}/publish`,
      body({ version: ready.version, when: null, reason: null }),
    );
    expect(first.status).toBe(200);

    const stale = await manager.call<Refusal>(
      `${ADMIN}/${ready.id}/publish`,
      body({ version: ready.version, when: null, reason: null }),
    );

    expect(stale.status).toBe(409);
    expect(stale.body.code).toBe('VERSION_CONFLICT');
    expect(stale.body.details.currentVersion).toBe(first.body.version);

    // One publish, one revision: the refused one wrote nothing.
    expect(await api.prisma.programmeRevision.count({ where: { programmeId: ready.id } })).toBe(1);
  });

  it('TP-59 refuses a status move the table does not allow', async () => {
    const ready = await programme('archived', { complete: true });

    await api.prisma.programme.update({ where: { id: ready.id }, data: { status: 'archived' } });

    const refused = await manager.call<Refusal>(
      `${ADMIN}/${ready.id}/publish`,
      body({ version: ready.version, when: null, reason: null }),
    );

    // An archived programme is a draft again before it is on a public page, so that it passes the
    // checklist once more on the way.
    expect(refused.status).toBe(409);
    expect(refused.body.code).toBe('PROGRAMME_STATE_INVALID');
  });

  it('TP-59 answers 404 for a programme nobody has', async () => {
    const refused = await manager.call<Refusal>(
      `${ADMIN}/019396aa-0000-7000-8000-00000000ffff/publish`,
      body({ version: 1, when: null, reason: null }),
    );

    expect(refused.status).toBe(404);
  });
});

function body(payload: unknown, method: 'POST' | 'PUT' = 'POST'): RequestInit {
  return { method, headers: { 'content-type': 'application/json' }, body: JSON.stringify(payload) };
}

/**
 * A programme, finished or bare.
 *
 * `complete: true` satisfies every item of the checklist, so a test about *publishing* is not
 * also a test about the checklist. A bare one is what the wizard leaves behind: an English title,
 * a kind, a web address and nothing else (`TP-55`).
 */
async function programme(
  name: string,
  options: { complete: boolean; type?: 'package' | 'day'; meeting?: boolean },
): Promise<{ id: string; slug: string; version: number }> {
  const slug = `tp329-${run}-${name}`;
  const dayTrip = options.type === 'day';
  const meeting = options.meeting ?? true;

  const created = await api.prisma.programme.create({
    data: {
      slug,
      type: { connect: { code: dayTrip ? 'day' : typeCode } },
      status: 'draft',
      title: options.complete ? { en: 'A finished trip', ar: 'رحلة مكتملة' } : { en: 'A bare draft', ar: '' },
      blurb: options.complete ? { en: 'Five days on the Nile.', ar: 'خمسة أيام على النيل.' } : undefined,
      days: dayTrip ? 1 : 5,
      nights: dayTrip ? 0 : 4,
      basePriceMinor: options.complete ? 100_000 : 0,
      currency: 'USD',
      policy: options.complete && meeting ? { meeting: { en: 'Luxor airport', ar: 'مطار الأقصر' } } : {},
    },
    select: { id: true, version: true },
  });

  if (options.complete) {
    await api.prisma.programmeCity.create({
      data: { programmeId: created.id, cityId, position: 0, timeSharePct: 100 },
    });
    await api.prisma.programmeDay.create({
      data: {
        programmeId: created.id,
        dayNo: 1,
        title: { en: 'Arrive in Luxor', ar: 'الوصول إلى الأقصر' },
        body: { en: 'Met at the airport.', ar: 'الاستقبال في المطار.' },
      },
    });
    await api.prisma.programmeMedia.create({ data: { programmeId: created.id, mediaId, position: 0 } });
    await api.prisma.schedule.create({ data: { programmeId: created.id, mode: 'weekly', weekdays: [6] } });
  }

  return { id: created.id, slug, version: created.version };
}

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
