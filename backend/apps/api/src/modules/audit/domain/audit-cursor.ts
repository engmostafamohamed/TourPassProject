import { DomainError, fieldProblem } from '@tourpass/shared';

/**
 * Where the next page of the log starts.
 *
 * **The log is read newest first and paged by a cursor, not by a page number**, and this file is
 * that decision. `audit_log` is the one table in the product that only ever grows and is written
 * to while somebody is reading it, which breaks offset paging in two ways a reader can see:
 *
 * - **Rows move under them.** Three new rows arrive, and page 2 begins with three rows page 1
 *   already showed. On a log, where somebody is looking for one event, that is the one failure
 *   that matters.
 * - **`OFFSET 20000` reads twenty thousand rows to throw them away.** The cost grows with the
 *   log, so the page nobody can reach is the oldest one — which is exactly what an audit is for.
 *
 * A keyset is `(createdAt, id)`, because `created_at` is millisecond precision and two rows
 * written in the same transaction share it. `id` is `uuid(7)`, so it breaks the tie in the same
 * direction time runs and the order is total.
 *
 * **There is no total and no page count**, for the same reason: `count(*)` with these filters is
 * a scan of the biggest table in the database, run again on every page, to print a number nobody
 * acts on. The screen offers *older*, which is the question a reader actually asks.
 */
export interface AuditCursor {
  createdAt: Date;
  id: string;
}

/**
 * The cursor as it travels: base64url of `<ISO instant>|<uuid>`.
 *
 * Opaque on purpose. A reader who can read it can hand back a different one, and the only thing
 * that should decide where a page starts is a row this API already returned — an invented cursor
 * is a query nobody planned. Encoding it also keeps the shape ours to change: `(createdAt, id)`
 * today, something else the day the index changes, with no client to update.
 */
export const encodeCursor = (cursor: AuditCursor): string =>
  Buffer.from(`${cursor.createdAt.toISOString()}|${cursor.id}`, 'utf8').toString('base64url');

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/iu;

/**
 * Reads one back, or refuses it.
 *
 * It throws `VALIDATION_FAILED` naming `cursor`, which is `D51`'s one shape: a cursor is an input
 * the caller sent, so a bad one is a field problem and not a 500. Every part is checked — a
 * truncated base64url decodes to something, and `new Date('nonsense')` is an `Invalid Date` that
 * Prisma turns into a database error halfway through the request rather than a refusal here.
 */
export function decodeCursor(raw: string): AuditCursor {
  const refuse = (): never => {
    throw new DomainError(
      'VALIDATION_FAILED',
      'That is not a page of this log.',
      fieldProblem('cursor', 'malformed', 'That is not a page of this log.'),
    );
  };

  const [at, id, ...rest] = Buffer.from(raw, 'base64url').toString('utf8').split('|');
  if (at === undefined || id === undefined || rest.length > 0) refuse();

  const createdAt = new Date(at as string);
  if (Number.isNaN(createdAt.getTime()) || !UUID.test(id as string)) refuse();

  return { createdAt, id: id as string };
}
