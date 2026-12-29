import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import { RecordAuditCommand, REDACTED } from '../../src/modules/audit/index.js';
import { newTotpSecret, totpCodeFor } from '../../src/modules/iam/index.js';
import { hashPassword, SecretBox } from '../../src/platform/crypto/index.js';
import { startApi, type Browser, type TestApi } from '../setup/test-app.js';

/**
 * `UC-S23` — the owner reads the activity log (`TP-75`, test `TP-299`).
 *
 * Two acceptance criteria, and both are claims about what comes back over HTTP:
 *
 * 1. the log can be narrowed by staff member, action, entity and date — so every filter is asked
 *    for and the rows that come back are counted, including the one that must **not**;
 * 2. an entry shows who, when, from which address, and before and after with sensitive fields
 *    masked — so the response is read field by field, and the masked one is checked to be
 *    `[redacted]` **and nothing else**.
 *
 * It needs a real database and a real HTTP call for reasons a unit test cannot reach:
 *
 * - **Keyset paging.** `nextCursor` is only meaningful against rows a planner actually ordered;
 *   a fake would test the fake's own `slice`.
 * - **The permission.** `settings.audit` is checked by a guard registered globally, so the only
 *   honest 403 is a real session whose role lacks the grant.
 * - **The masking.** What matters is what is in the `jsonb` column and comes back out of it.
 *
 * It builds everything it reads and deletes it afterwards (`TP-42`, `TP-459`): CI migrates an
 * empty database and never seeds one, and `audit_log` has no foreign key to the actor on
 * purpose, so nothing is cleared for us.
 */

const AUDIT = '/api/v1/admin/audit-log';
const SIGN_IN = '/api/v1/admin/auth/sign-in';
const VERIFY = '/api/v1/admin/auth/verify';

const PASSWORD = 'the nile is long';
const run = Date.now().toString(36);
const addressFor = (name: string): string => `tp299.${name}.${run}@example.invalid`;

/**
 * Every row this file writes carries it **in its `entityId`**, and not in its `entity`.
 *
 * `assertAuditEntry` requires the action to begin with the entity (`booking.cancel` on
 * `booking`), so a run-marked entity would make every fixture refuse — the entities here are
 * therefore the product's own.
 */
const idFor = (name: string): string => `tp299-${run}-${name}`;

/**
 * The window every read is bounded by, and the only thing that isolates this suite.
 *
 * The fixtures are back-dated into early December while every other suite's audit rows are
 * written at *now*, so `entity=booking` means this run's two rows and nobody else's. Without it
 * a filter test would be a measurement of which files happened to run first — the fault
 * `TP-92`'s dead-letter queue and `TP-54`'s outbox both turned out to be.
 */
const WINDOW = 'from=2026-11-30T00:00:00.000Z&to=2026-12-10T00:00:00.000Z';

interface AuditRow {
  id: string;
  actorType: string;
  actorId: string | null;
  actorName: string | null;
  action: string;
  entity: string;
  entityId: string | null;
  before: unknown;
  after: unknown;
  ip: string | null;
  createdAt: string;
}

let api: TestApi;
let reader: Browser;
let stranger: Browser;
let nadia: { id: string; name: string };
let omarId: string;
let readerRoleId: string;
let plainRoleId: string;

beforeAll(async () => {
  api = await startApi();

  await api.prisma.permission.upsert({
    where: { code: 'settings.audit' },
    update: {},
    create: { code: 'settings.audit', module: 'settings' },
  });

  const allowed = await api.prisma.role.create({
    data: { code: `tp299-reader-${run}`, name: { en: 'Owner', ar: 'المالك' } },
  });
  readerRoleId = allowed.id;
  await api.prisma.rolePermission.create({
    data: { roleId: readerRoleId, permissionCode: 'settings.audit', level: 'full' },
  });

  // Somebody with no settings access at all, for the 403.
  const plain = await api.prisma.role.create({
    data: { code: `tp299-plain-${run}`, name: { en: 'Guide', ar: 'مرشد' } },
  });
  plainRoleId = plain.id;

  const me = await staff('reader', readerRoleId);
  reader = me.browser;
  stranger = (await staff('plain', plainRoleId)).browser;

  // The two actors the rows are attributed to. `nadia` is a real staff row, so the endpoint has
  // a name to resolve; `omarId` is not, which is what a deleted account looks like.
  nadia = { id: me.id, name: me.name };
  omarId = crypto.randomUUID();

  await seedRows();
});

afterAll(async () => {
  await api.prisma.auditLog.deleteMany({ where: { entityId: { startsWith: `tp299-${run}-` } } });
  const mine = { endsWith: `${run}@example.invalid` };
  const team = await api.prisma.staff.findMany({ where: { email: mine }, select: { id: true } });
  // A sign-in writes its own audit row (`TP-54`), and that one is about the staff member rather
  // than about this run's entity.
  await api.prisma.auditLog.deleteMany({ where: { entityId: { in: team.map((row) => row.id) } } });
  await api.prisma.staff.deleteMany({ where: { email: mine } });
  await api.prisma.rolePermission.deleteMany({ where: { roleId: { in: [readerRoleId, plainRoleId] } } });
  await api.prisma.role.deleteMany({ where: { id: { in: [readerRoleId, plainRoleId] } } });
  await api.close();
});

/**
 * Five rows, written through the **real command** out of the real module graph.
 *
 * Not inserted with Prisma directly: masking happens inside the command (`TP-461`), so a row put
 * in by hand would let this suite assert a mask that the product does not apply.
 */
async function seedRows(): Promise<void> {
  const record = api.get(RecordAuditCommand);

  // Oldest first, so the newest-first order is something the response has to produce.
  const rows = [
    {
      at: '2026-12-01T09:00:00.000Z',
      entry: {
        actor: { type: 'staff' as const, id: nadia.id },
        action: 'booking.cancel',
        entity: 'booking',
        entityId: idFor('b1'),
        before: { status: 'held' },
        after: { status: 'cancelled' },
        ip: '41.33.12.9',
      },
    },
    {
      at: '2026-12-03T09:00:00.000Z',
      entry: {
        actor: { type: 'staff' as const, id: nadia.id },
        action: 'staff.invite',
        entity: 'staff',
        entityId: idFor('s1'),
        after: {
          email: 'mariam@tourpass.test',
          passwordHash: 'not-a-real-hash',
          totpSecretEncrypted: 'v1.a.b.c',
        },
        ip: '41.33.12.9',
      },
    },
    {
      at: '2026-12-05T09:00:00.000Z',
      entry: {
        actor: { type: 'staff' as const, id: omarId },
        action: 'staff.invite',
        entity: 'staff',
        entityId: idFor('s2'),
        after: { email: 'bassem@tourpass.test' },
        ip: '197.54.1.2',
      },
    },
    {
      at: '2026-12-07T09:00:00.000Z',
      entry: {
        actor: { type: 'system' as const, id: null },
        action: 'booking.cancel',
        entity: 'booking',
        entityId: idFor('b2'),
        after: { status: 'cancelled', reason: 'hold_expired' },
      },
    },
    {
      at: '2026-12-09T09:00:00.000Z',
      entry: {
        actor: { type: 'staff' as const, id: nadia.id },
        action: 'role.update',
        entity: 'role',
        entityId: idFor('r1'),
        before: { team: 1 },
        after: { team: 2 },
        ip: '41.33.12.9',
      },
    },
  ];

  for (const row of rows) {
    await record.run(api.prisma, row.entry);
    // `created_at` defaults to now, and the whole point of a date filter is that it does not.
    await api.prisma.auditLog.updateMany({
      where: { entityId: row.entry.entityId },
      data: { createdAt: new Date(row.at) },
    });
  }
}

/** A staff member who can sign in, written the way an accepted invitation leaves one. */
async function staff(name: string, roleId: string): Promise<{ browser: Browser; id: string; name: string }> {
  const secret = newTotpSecret();
  const email = addressFor(name);
  const fullName = `Test ${name} ${run}`;

  const row = await api.prisma.staff.create({
    data: {
      email,
      name: fullName,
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

  return { browser, id: row.id, name: fullName };
}

/** This run's rows only, whatever else the database holds. */
async function read(
  query: string,
  browser: Browser = reader,
): Promise<{ status: number; rows: AuditRow[]; nextCursor: string | null }> {
  // The window is a **default**, not an extra: a test that names its own `from` or `to` replaces
  // that end of it. Appending both would send the key twice, which Express reads as an array and
  // the schema then refuses — three tests failed exactly that way before this was a merge.
  const search = new URLSearchParams(WINDOW);
  for (const [key, value] of new URLSearchParams(query)) search.set(key, value);

  const reply = await browser.call<{ rows: AuditRow[]; nextCursor: string | null }>(
    `${AUDIT}?${search.toString()}`,
  );

  return { status: reply.status, rows: reply.body?.rows ?? [], nextCursor: reply.body?.nextCursor ?? null };
}

/** This run's two booking rows. */
const bookings = 'entity=booking';

describe('TP-75 reading the activity log', () => {
  it('answers newest first, which is how a log is read', async () => {
    const { status, rows } = await read(`${bookings}&limit=50`);

    expect(status).toBe(200);
    expect(rows.map((row) => row.entityId)).toEqual([idFor('b2'), idFor('b1')]);
  });

  it('shows who, when, from which address, and what changed — criterion 2', async () => {
    const { rows } = await read(`${bookings}&entityId=${idFor('b1')}`);

    expect(rows).toHaveLength(1);
    expect(rows[0]).toMatchObject({
      actorType: 'staff',
      actorId: nadia.id,
      // The name is resolved by the endpoint: `actor_id` is not a foreign key, so Prisma has no
      // relation to follow and the log has to look it up itself.
      actorName: nadia.name,
      action: 'booking.cancel',
      entityId: idFor('b1'),
      before: { status: 'held' },
      after: { status: 'cancelled' },
      ip: '41.33.12.9',
    });
    expect(rows[0]?.createdAt).toBe('2026-12-01T09:00:00.000Z');
  });

  it('names nobody for a job, and nobody for an account that is gone', async () => {
    const job = await read(`${bookings}&entityId=${idFor('b2')}`);
    const deleted = await read(`entity=staff&entityId=${idFor('s2')}`);

    expect(job.rows[0]).toMatchObject({ actorType: 'system', actorId: null, actorName: null, ip: null });
    // A staff row that no longer exists: the id is still recorded, so the row outlives the
    // account, and there is simply no name to answer with.
    expect(deleted.rows[0]).toMatchObject({ actorType: 'staff', actorId: omarId, actorName: null });
  });

  it('gives back the mask and never the secret', async () => {
    const { rows } = await read(`entity=staff&entityId=${idFor('s1')}`);
    const after = rows[0]?.after as Record<string, unknown>;

    expect(after).toEqual({
      email: 'mariam@tourpass.test',
      passwordHash: REDACTED,
      totpSecretEncrypted: REDACTED,
    });
    // Said twice on purpose: the value is what matters, and the whole body is what a reader
    // actually receives.
    expect(JSON.stringify(rows[0])).not.toContain('not-a-real-hash');
    expect(JSON.stringify(rows[0])).not.toContain('v1.a.b.c');
  });

  describe('criterion 1: the filters', () => {
    it('narrows to one staff member', async () => {
      const { rows } = await read(`actorId=${nadia.id}&limit=50`);

      expect(rows.length).toBeGreaterThan(0);
      for (const row of rows) expect(row.actorId).toBe(nadia.id);
      // The job and the deleted account's row are both this run's and both left out.
      expect(rows.map((row) => row.entityId)).not.toContain(idFor('b2'));
      expect(rows.map((row) => row.entityId)).not.toContain(idFor('s2'));
    });

    it('narrows to one action', async () => {
      const { rows } = await read(`entity=staff&action=staff.invite`);

      expect(rows.map((row) => row.entityId)).toEqual([idFor('s2'), idFor('s1')]);
    });

    it('narrows to one kind of record, and to one record', async () => {
      const kind = await read(`entity=role`);
      const one = await read(`${bookings}&entityId=${idFor('b1')}`);

      expect(kind.rows.map((row) => row.entityId)).toEqual([idFor('r1')]);
      expect(one.rows.map((row) => row.entityId)).toEqual([idFor('b1')]);
    });

    it('narrows to a window, and the window is inclusive at both ends', async () => {
      const { rows } = await read(`${bookings}&from=2026-12-01T09:00:00.000Z&to=2026-12-01T09:00:00.000Z`);

      // The row written at exactly that instant is in the window. An exclusive bound would make
      // "the 1st to the 1st" an empty answer, which reads as nothing having happened.
      expect(rows.map((row) => row.entityId)).toEqual([idFor('b1')]);
    });

    it('leaves out what falls outside the window', async () => {
      const { rows } = await read(`${bookings}&from=2026-12-06T00:00:00.000Z`);

      expect(rows.map((row) => row.entityId)).toEqual([idFor('b2')]);
    });

    it('combines filters, which is what somebody tracing a change actually does', async () => {
      const { rows } = await read(
        `actorId=${nadia.id}&action=booking.cancel&entity=booking&to=2026-12-02T00:00:00.000Z`,
      );

      expect(rows.map((row) => row.entityId)).toEqual([idFor('b1')]);
    });

    it('refuses a malformed action rather than answering the whole log', async () => {
      const reply = await reader.call<{ code: string; details?: { fields?: { path: string }[] } }>(
        `${AUDIT}?action=Cancelled the booking`,
      );

      expect(reply.status).toBe(422);
      expect(reply.body.code).toBe('VALIDATION_FAILED');
      expect(reply.body.details?.fields?.[0]?.path).toBe('action');
    });
  });

  describe('paging', () => {
    it('hands back a cursor and carries on from it, with no row twice and none missed', async () => {
      const first = await read(`${bookings}&limit=1`);
      expect(first.rows.map((row) => row.entityId)).toEqual([idFor('b2')]);
      expect(first.nextCursor).not.toBeNull();

      const second = await read(`${bookings}&limit=1&cursor=${encodeURIComponent(first.nextCursor!)}`);
      expect(second.rows.map((row) => row.entityId)).toEqual([idFor('b1')]);

      // The last page says so, rather than offering a cursor onto nothing.
      expect(second.nextCursor).toBeNull();
    });

    it('refuses a cursor that was not one of ours', async () => {
      const reply = await reader.call<{ code: string; details?: { fields?: { path: string }[] } }>(
        `${AUDIT}?cursor=not-a-cursor`,
      );

      expect(reply.status).toBe(422);
      expect(reply.body.details?.fields?.[0]?.path).toBe('cursor');
    });
  });

  describe('who may read it', () => {
    it('refuses a staff member whose role does not reach settings', async () => {
      const refused = await read(bookings, stranger);

      expect(refused.status).toBe(403);
    });

    it('refuses somebody who is not signed in at all', async () => {
      const reply = await api.browser().call(`${AUDIT}?${bookings}&${WINDOW}`);

      expect(reply.status).toBe(401);
    });
  });
});
