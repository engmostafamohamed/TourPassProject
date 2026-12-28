import { afterAll, afterEach, beforeAll, describe, expect, it } from 'vitest';

import { AUDIT_ACTOR_TYPES, RecordAuditCommand, REDACTED } from '../../src/modules/audit/index.js';
import { startApi, type TestApi } from '../setup/test-app.js';

/**
 * `TP-461`: the audit log, written for the first time.
 *
 * `audit_log` has existed since `TP-88` and nothing had ever written to it, so `UC-S01`'s *"every
 * sign-in is recorded"*, `UC-S02`'s *"every save is recorded"* and `UC-J05`'s *"flagged for
 * Finance"* all had nowhere to go. This asks the **real command out of the real module graph**,
 * against a real PostgreSQL.
 *
 * It has to be a real database for three reasons a fake cannot reach:
 *
 * 1. **The rollback.** The whole shape of the command is that the row commits with the change it
 *    describes (`D36`). A fake can say `create` was called; only a transaction that is thrown
 *    out of can say the row is not there afterwards.
 * 2. **The enum.** `actor_type` is a PostgreSQL enum. A member the domain declares and the
 *    database does not is accepted by TypeScript and refused by the column.
 * 3. **The `jsonb`.** Masking is the one thing in this module that cannot be undone, so what
 *    matters is what is **in the column**, read back out, and not what was handed to a double.
 *
 * It builds everything it needs and **reads no seeded row**: an integration test that reads the
 * seed is green only on the machine it was written on (`TP-42`). It also deletes what it creates
 * — three suites have already been broken by a fourth leaving rows behind (`TP-53`, `TP-371`,
 * `TP-459`).
 */

const run = Date.now().toString(36);
/** Every row this file writes carries it, so the cleanup can find them and nothing else. */
const ENTITY = `tp461-${run}`;

let api: TestApi;
let record: RecordAuditCommand;

beforeAll(async () => {
  api = await startApi();
  record = api.get(RecordAuditCommand);
});

afterEach(async () => {
  await api.prisma.auditLog.deleteMany({ where: { entity: ENTITY } });
});

afterAll(async () => {
  await api.prisma.auditLog.deleteMany({ where: { entity: ENTITY } });
  await api.close();
});

describe('TP-461 the audit log', () => {
  it('writes a row a reader can find by what it was about', async () => {
    const actorId = crypto.randomUUID();

    await record.run(api.prisma, {
      actor: { type: 'staff', id: actorId },
      action: `${ENTITY}.update`,
      entity: ENTITY,
      entityId: 'TP-LUXA-7335',
      before: { status: 'confirmed' },
      after: { status: 'cancelled' },
      ip: '41.33.1.9',
    });

    const rows = await api.prisma.auditLog.findMany({ where: { entity: ENTITY } });

    expect(rows).toHaveLength(1);
    expect(rows[0]).toMatchObject({
      actorType: 'staff',
      actorId,
      action: `${ENTITY}.update`,
      entity: ENTITY,
      entityId: 'TP-LUXA-7335',
      before: { status: 'confirmed' },
      after: { status: 'cancelled' },
      ip: '41.33.1.9',
    });
    // The table is append-only, so a row has `created_at` and no `updated_at` (`audit.prisma`).
    expect(rows[0]?.createdAt).toBeInstanceOf(Date);
  });

  it('keeps a secret out of the column, which is the only place it matters', async () => {
    await record.run(api.prisma, {
      actor: { type: 'system', id: null },
      action: `${ENTITY}.create`,
      entity: ENTITY,
      after: {
        email: 'ops@example.invalid',
        passwordHash: '$argon2id$v=19$m=19456,t=2,p=1$real-looking',
        totpSecretEncrypted: 'JBSWY3DPEHPK3PXP',
        // `customer_documents.numberEncrypted`: the column name is the only clue that the value
        // is a passport number. Here because the first version of this test used
        // `totpSecretEncrypted` alone, and that one is already caught by `secret` — so dropping
        // `encrypted` from the list left the test green. A break that is not a break is worse
        // than no break: it says the list is covered when one entry of it is not.
        numberEncrypted: 'A9988776',
        travellers: [{ fullName: 'Nadia Farouk', passportNumber: 'A1234567' }],
      },
    });

    const row = await api.prisma.auditLog.findFirstOrThrow({ where: { entity: ENTITY } });

    // Read back out of `jsonb`, not out of the object that went in.
    expect(row.after).toEqual({
      email: 'ops@example.invalid',
      passwordHash: REDACTED,
      totpSecretEncrypted: REDACTED,
      numberEncrypted: REDACTED,
      travellers: [{ fullName: 'Nadia Farouk', passportNumber: REDACTED }],
    });

    const asText = JSON.stringify(row.after);
    expect(asText).not.toContain('argon2id');
    expect(asText).not.toContain('JBSWY3DPEHPK3PXP');
    expect(asText).not.toContain('A9988776');
    expect(asText).not.toContain('A1234567');
  });

  it('writes a job with no actor id at all', async () => {
    await record.run(api.prisma, {
      actor: { type: 'system', id: null },
      action: `${ENTITY}.delete`,
      entity: ENTITY,
    });

    const row = await api.prisma.auditLog.findFirstOrThrow({ where: { entity: ENTITY } });

    expect(row.actorType).toBe('system');
    expect(row.actorId).toBeNull();
    expect(row.ip).toBeNull();
  });

  // Reason 2 above. The list in `audit-entry.ts` is asserted equal to the generated enum by a
  // unit test; this asks the column itself, which is the only thing that can refuse a value.
  it.each(AUDIT_ACTOR_TYPES)('the column accepts the actor type %s', async (type) => {
    await record.run(api.prisma, {
      actor: { type, id: type === 'system' ? null : crypto.randomUUID() },
      action: `${ENTITY}.create`,
      entity: ENTITY,
    });

    const row = await api.prisma.auditLog.findFirstOrThrow({ where: { entity: ENTITY } });

    expect(row.actorType).toBe(type);
  });

  // Reason 1, and the property the whole command is shaped around: an audit row for a change
  // that was rolled back is a log of something that never happened.
  it('leaves no row behind when the caller rolls back', async () => {
    await expect(
      api.prisma.$transaction(async (tx) => {
        await record.run(tx, {
          actor: { type: 'staff', id: crypto.randomUUID() },
          action: `${ENTITY}.update`,
          entity: ENTITY,
        });

        // Inside the transaction the row is already there, which is what makes the rollback the
        // thing being tested rather than the insert never having happened.
        await expect(tx.auditLog.count({ where: { entity: ENTITY } })).resolves.toBe(1);

        throw new Error('the change itself failed');
      }),
    ).rejects.toThrow('the change itself failed');

    await expect(api.prisma.auditLog.count({ where: { entity: ENTITY } })).resolves.toBe(0);
  });

  it('commits with the change when the caller commits', async () => {
    await api.prisma.$transaction(async (tx) => {
      await record.run(tx, {
        actor: { type: 'staff', id: crypto.randomUUID() },
        action: `${ENTITY}.create`,
        entity: ENTITY,
      });
    });

    await expect(api.prisma.auditLog.count({ where: { entity: ENTITY } })).resolves.toBe(1);
  });

  it('refuses a malformed action without writing anything', async () => {
    await expect(
      record.run(api.prisma, {
        actor: { type: 'staff', id: crypto.randomUUID() },
        action: 'Cancelled it',
        entity: ENTITY,
      }),
    ).rejects.toThrow(/is not an audit action/u);

    await expect(api.prisma.auditLog.count({ where: { entity: ENTITY } })).resolves.toBe(0);
  });
});
