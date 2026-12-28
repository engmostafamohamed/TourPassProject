import { Injectable } from '@nestjs/common';

import { Prisma } from '../../../../generated/prisma/client.js';
import type { PrismaTransaction } from '../../../../platform/database/index.js';
import { assertAuditEntry, type AuditEntry } from '../../domain/audit-entry.js';
import { redact } from '../../domain/redaction.js';

/**
 * Writes one row of the audit log — the only thing in the product that does.
 *
 * ## It takes the caller's transaction, and that is the whole shape of it
 *
 * An audit row for a change that was rolled back is a log of something that never happened, and
 * a change that committed with no row is a change nobody can find. Both are worse than either
 * being slow, so the row commits with the thing it describes — `D36`'s argument for the outbox,
 * one table over.
 *
 * A caller with nothing to be atomic with passes the client itself: `PrismaService` satisfies
 * `PrismaTransaction`, so `record.run(this.prisma, …)` is a plain insert. That is the right call
 * for a job reporting a finding — there is nothing it could be rolled back with.
 *
 * ## Masked on the way in
 *
 * `before` and `after` go through `redact` here, not at the call site and not on the way out. A
 * caller that remembered is a caller; a caller that forgot would put a credential in a table
 * built to be kept for years (Law 151 of 2020). One place, every time, with no way round it.
 *
 * ## What it does not do
 *
 * It never throws for a reason the caller could not have prevented, and it never swallows one it
 * could: `assertAuditEntry` refuses a malformed action, which is a programming mistake, while a
 * database failure propagates — it is inside the caller's transaction, so failing to log is
 * failing to make the change, which is the correct answer for a table that exists to be trusted.
 */
@Injectable()
export class RecordAuditCommand {
  /**
   * @param db The caller's transaction, or the Prisma client when there is nothing to join.
   */
  async run(db: PrismaTransaction, entry: AuditEntry): Promise<void> {
    assertAuditEntry(entry);

    await db.auditLog.create({
      data: {
        actorType: entry.actor.type,
        actorId: entry.actor.id,
        action: entry.action,
        entity: entry.entity,
        entityId: entry.entityId ?? null,
        before: jsonFor(entry.before),
        after: jsonFor(entry.after),
        ip: entry.ip ?? null,
      },
    });
  }
}

/**
 * The redacted value, with "there was nothing" spelt the way a nullable `jsonb` column spells it.
 *
 * `Prisma.DbNull` is **SQL NULL**, which is what `before` means for a row that created something:
 * the field is empty. `Prisma.JsonNull` would store the JSON value `null` instead — a column
 * holding something, which reads back the same through Prisma and differently in SQL, so a
 * `WHERE before IS NULL` would miss it.
 *
 * The first version of this passed `redact(...)` straight through with a comment claiming a
 * nullable column "takes a JSON null happily". It does not: Prisma types the input as
 * `NullableJsonNullValueInput | InputJsonValue`, and a plain `null` is neither. `pnpm typecheck`
 * is what said so.
 */
function jsonFor(value: unknown): Prisma.InputJsonValue | Prisma.NullableJsonNullValueInput {
  const redacted = redact(value);

  return redacted === null ? Prisma.DbNull : redacted;
}
