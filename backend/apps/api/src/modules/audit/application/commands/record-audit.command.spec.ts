import { describe, expect, it, vi } from 'vitest';

import { Prisma } from '../../../../generated/prisma/client.js';
import type { PrismaTransaction } from '../../../../platform/database/index.js';
import { REDACTED } from '../../domain/redaction.js';
import { RecordAuditCommand } from './record-audit.command.js';

/**
 * `TP-461`: the one unit the command owns is **what goes into the columns**.
 *
 * The double here is two levels deep and nothing more — `{ auditLog: { create } }` — because the
 * question is which `data` object is handed over, not what Prisma does with it. Whether the row
 * actually lands, and whether the database accepts the actor type and the uuid, is
 * `audit-log.int-spec.ts`: this repository has been caught four times by a fake that was
 * plausible and wrong, so the fake is kept too small to be wrong about anything.
 */
function fakeDb(): { db: PrismaTransaction; create: ReturnType<typeof vi.fn> } {
  const create = vi.fn().mockResolvedValue({});

  return { db: { auditLog: { create } } as unknown as PrismaTransaction, create };
}

/** The `data` object the command handed Prisma. */
function dataOf(create: ReturnType<typeof vi.fn>): Record<string, unknown> {
  const call = create.mock.calls[0]?.[0] as { data: Record<string, unknown> } | undefined;
  if (call === undefined) throw new Error('auditLog.create was never called.');

  return call.data;
}

describe('RecordAuditCommand', () => {
  it('writes who, what, which row and from where', async () => {
    const { db, create } = fakeDb();

    await new RecordAuditCommand().run(db, {
      actor: { type: 'staff', id: '0193f0a0-0000-7000-8000-000000000001' },
      action: 'booking.cancel',
      entity: 'booking',
      entityId: 'TP-LUXA-7335',
      ip: '41.33.1.9',
    });

    expect(create).toHaveBeenCalledWith({
      data: {
        actorType: 'staff',
        actorId: '0193f0a0-0000-7000-8000-000000000001',
        action: 'booking.cancel',
        entity: 'booking',
        entityId: 'TP-LUXA-7335',
        before: Prisma.DbNull,
        after: Prisma.DbNull,
        ip: '41.33.1.9',
      },
    });
  });

  it('masks a secret in before and after, so no caller has to remember to', async () => {
    const { db, create } = fakeDb();

    await new RecordAuditCommand().run(db, {
      actor: { type: 'system', id: null },
      action: 'staff.update',
      entity: 'staff',
      before: { email: 'ops@tourpass.test', passwordHash: '$argon2id$v=19$...' },
      after: { email: 'ops@tourpass.test', passwordHash: '$argon2id$v=19$changed' },
    });

    const data = dataOf(create);

    expect(data.before).toEqual({ email: 'ops@tourpass.test', passwordHash: REDACTED });
    expect(data.after).toEqual({ email: 'ops@tourpass.test', passwordHash: REDACTED });
  });

  it('turns an absent id, ip, before and after into null, never undefined', async () => {
    const { db, create } = fakeDb();

    await new RecordAuditCommand().run(db, {
      actor: { type: 'system', id: null },
      action: 'session.delete',
      entity: 'session',
    });

    expect(dataOf(create)).toMatchObject({
      actorId: null,
      entityId: null,
      // SQL NULL, not the JSON value `null` — see `jsonFor`.
      before: Prisma.DbNull,
      after: Prisma.DbNull,
      ip: null,
    });
  });

  it('refuses a malformed action before it touches the database', async () => {
    const { db, create } = fakeDb();

    await expect(
      new RecordAuditCommand().run(db, {
        actor: { type: 'staff', id: '0193f0a0-0000-7000-8000-000000000001' },
        action: 'Cancelled The Booking',
        entity: 'booking',
      }),
    ).rejects.toThrow(/is not an audit action/u);

    expect(create).not.toHaveBeenCalled();
  });

  it('writes through whichever client it is given, so a caller can join its transaction', async () => {
    const first = fakeDb();
    const second = fakeDb();
    const command = new RecordAuditCommand();
    const entry = {
      actor: { type: 'staff' as const, id: '0193f0a0-0000-7000-8000-000000000001' },
      action: 'programme.update',
      entity: 'programme',
    };

    await command.run(first.db, entry);
    await command.run(second.db, entry);

    expect(first.create).toHaveBeenCalledTimes(1);
    expect(second.create).toHaveBeenCalledTimes(1);
  });
});
