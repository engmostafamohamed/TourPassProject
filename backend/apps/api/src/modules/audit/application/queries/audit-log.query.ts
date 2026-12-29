import { Injectable } from '@nestjs/common';
import type { Prisma } from '../../../../generated/prisma/client.js';
import type { AuditLogModel } from '../../../../generated/prisma/models.js';

import { PrismaService } from '../../../../platform/database/prisma.service.js';
import { type AuditActorType } from '../../domain/audit-entry.js';
import { type AuditCursor, encodeCursor } from '../../domain/audit-cursor.js';

/**
 * How many rows one page holds, and the most a caller may ask for.
 *
 * `UC-S23`'s own sub-task puts it plainly: this is the one table that only grows, so an unbounded
 * list is both a slow query and an export nobody authorised. A ceiling here is what makes the
 * endpoint safe whatever a caller sends.
 */
export const AUDIT_PAGE_SIZE = 50;
export const AUDIT_MAX_PAGE_SIZE = 200;

/**
 * What narrows the log, and **every one of these is a column with an index behind it**.
 *
 * `(createdAt)`, `(actorType, actorId)` and `(entity, entityId)` have been on the table since
 * `TP-88`. There is deliberately **no search over `before` or `after`**: they are `jsonb` holding
 * whole rows, so a text search across them is a sequential scan of the biggest table in the
 * database offered to the reader as a feature.
 *
 * `action` and `entity` are matched **exactly**, and the screen asks for them as text rather than
 * as a menu. A menu would need the list of actions that exist, which is `SELECT DISTINCT action`
 * — that same scan — and the alternative, a list of every action the code can write, would be a
 * second place to keep in step with the call sites and nothing would notice when it drifted. A
 * reader clicks the action on a row to see more of the same, which is how the question is really
 * asked.
 */
export interface AuditFilter {
  actorType?: AuditActorType;
  /** One staff member, customer or agent: `UC-S23`'s *"filter by staff member"*. */
  actorId?: string;
  action?: string;
  entity?: string;
  entityId?: string;
  /** Inclusive. Cairo is what the reader sees; this is the instant it means (`D12`). */
  from?: Date;
  /** Inclusive. */
  to?: Date;
  limit?: number;
  cursor?: AuditCursor;
}

export interface AuditLogRow {
  id: string;
  actorType: AuditActorType;
  actorId: string | null;
  /**
   * The actor's name, where we still have one.
   *
   * **Null is a real answer, not a missing join.** `actorId` is deliberately not a foreign key
   * (`audit.prisma`) so that the log survives the actor being deleted, which means a row can name
   * somebody who is no longer in the table. The screen says so rather than printing a blank.
   */
  actorName: string | null;
  action: string;
  entity: string;
  entityId: string | null;
  before: unknown;
  after: unknown;
  ip: string | null;
  createdAt: Date;
}

export interface AuditLogPage {
  rows: AuditLogRow[];
  /** Where the next, older page starts. Null when this one reached the end. */
  nextCursor: string | null;
}

/**
 * **Measured, not assumed** (`TP-152` asks for it): 20,000 rows loaded, `ANALYZE`d, every filter
 * explained, then deleted again.
 *
 * The three indexes `audit.prisma` has carried since `TP-88` are enough, and no migration is
 * added on this evidence:
 *
 * - unfiltered, a date window, and a cursor are all an **`Index Scan Backward using
 *   audit_log_created_at_idx`** — 0.1 to 0.2 ms, and flat in the size of the table, because the
 *   scan stops at 51 rows;
 * - a selective actor is an **`Index Scan using audit_log_actor_type_actor_id_idx`** and a sort
 *   of what it found — 0.1 ms, which is right while one person's own history is small;
 * - `entity` with no actor walks the date index and filters, removing 156 rows to answer 51.
 *
 * Composite `(actor_id, created_at DESC)` and `(entity, created_at DESC)` indexes were created,
 * measured and dropped: **the planner used neither**, so they would be two indexes to write on
 * every insert and nothing to read them. The case to watch is a filter that matches nothing
 * recent on a far larger table, where walking the date index backward is linear; that is a
 * measurement to take again when the log is millions of rows, not a guess to index against now.
 */
@Injectable()
export class AuditLogQuery {
  constructor(private readonly prisma: PrismaService) {}

  async run(filter: AuditFilter = {}): Promise<AuditLogPage> {
    const limit = Math.min(Math.max(filter.limit ?? AUDIT_PAGE_SIZE, 1), AUDIT_MAX_PAGE_SIZE);

    const rows = await this.prisma.auditLog.findMany({
      where: whereFrom(filter),
      // Newest first, which is the only order an activity log is read in, and the one the cursor
      // walks. `id` breaks a tie: `created_at` is millisecond precision, so two rows written in
      // one transaction share it, and without a second key a page could repeat or skip one.
      orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
      // One more than asked for, to find out whether there is another page without counting the
      // table. The extra row is dropped; it only ever decides the cursor.
      take: limit + 1,
    });

    const page = rows.slice(0, limit);
    const last = page.at(-1);

    return {
      rows: await this.named(page),
      nextCursor: rows.length > limit && last ? encodeCursor(last) : null,
    };
  }

  /**
   * Puts a name beside each actor, in one query rather than one per row.
   *
   * It cannot be a Prisma relation, because `actorId` is not a foreign key — so this is a second
   * read, and the map is what keeps it to one. Only staff are looked up: a customer's or an
   * agent's name is their own personal data and the log is read by whoever holds
   * `settings.audit`, which is about what **staff** did (Law 151 of 2020). Their id is still in
   * the row for anyone who needs to follow it.
   */
  private async named(rows: readonly AuditLogModel[]): Promise<AuditLogRow[]> {
    const staffIds = [
      ...new Set(
        rows.filter((row) => row.actorType === 'staff' && row.actorId).map((row) => row.actorId as string),
      ),
    ];

    const names = new Map(
      staffIds.length === 0
        ? []
        : (
            await this.prisma.staff.findMany({
              where: { id: { in: staffIds } },
              select: { id: true, name: true },
            })
          ).map((staff) => [staff.id, staff.name] as const),
    );

    return rows.map((row) => ({
      id: row.id,
      actorType: row.actorType,
      actorId: row.actorId,
      actorName: row.actorId === null ? null : (names.get(row.actorId) ?? null),
      action: row.action,
      entity: row.entity,
      entityId: row.entityId,
      before: row.before,
      after: row.after,
      ip: row.ip,
      createdAt: row.createdAt,
    }));
  }
}

/**
 * The filter as a `where`, with the cursor folded into the same clause.
 *
 * The keyset is `(createdAt, id) < (cursor.createdAt, cursor.id)`, written as the two cases
 * PostgreSQL would compare: an older instant, or the same instant and a lower id. Prisma's own
 * `cursor`/`skip` would do this for a single key, and this table needs two.
 */
export function whereFrom(filter: AuditFilter): Prisma.AuditLogWhereInput {
  const createdAt: Prisma.DateTimeFilter = {};
  if (filter.from) createdAt.gte = filter.from;
  if (filter.to) createdAt.lte = filter.to;

  return {
    ...(filter.actorType ? { actorType: filter.actorType } : {}),
    ...(filter.actorId ? { actorId: filter.actorId } : {}),
    ...(filter.action ? { action: filter.action } : {}),
    ...(filter.entity ? { entity: filter.entity } : {}),
    ...(filter.entityId ? { entityId: filter.entityId } : {}),
    ...(filter.from || filter.to ? { createdAt } : {}),
    ...(filter.cursor
      ? {
          OR: [
            { createdAt: { lt: filter.cursor.createdAt } },
            { createdAt: filter.cursor.createdAt, id: { lt: filter.cursor.id } },
          ],
        }
      : {}),
  };
}
