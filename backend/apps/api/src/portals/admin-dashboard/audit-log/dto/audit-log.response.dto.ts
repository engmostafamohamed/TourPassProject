import { z } from 'zod';

import { AUDIT_ACTOR_TYPES, type AuditLogPage } from '../../../../modules/audit/index.js';

/**
 * Anything a `jsonb` column holds, as the contract describes it.
 *
 * `before` and `after` are arbitrary — they are whole rows and whole request bodies — so there
 * is nothing truthful to say about their shape beyond *it is JSON*. Saying more would be a
 * contract that lies the first time a new entity is logged.
 */
const anyJson = z
  .unknown()
  .nullable()
  .describe(
    'The values, as they were stored. Any secret was replaced with `[redacted]` **when the row ' +
      'was written**, never on the way out — a log that holds a secret has already leaked it to ' +
      'everyone with database access. A key reading `[redacted]` was there; a key that is ' +
      'absent was not sent.',
  );

/** One entry, which is `UC-S23` criterion 2: who, when, from which address, and before against after. */
export const auditRowSchema = z
  .object({
    id: z.uuid().describe('The row.'),
    actorType: z.enum(AUDIT_ACTOR_TYPES).describe('Who did it. `system` is a job and has no id.'),
    actorId: z.string().nullable().describe('Which one. Null for a job.'),
    actorName: z
      .string()
      .nullable()
      .describe(
        'What to call them, for a staff actor we still hold. **Null is a real answer**: the log ' +
          'keeps no foreign key to the actor on purpose, so it survives the account being ' +
          'deleted and a row can name somebody who is no longer here. A customer or an agent is ' +
          'never named, because their name is their own personal data and this log is about ' +
          'what staff did.',
      ),
    action: z.string().describe('What happened, as `<entity>.<verb>`.').meta({ example: 'staff.disable' }),
    entity: z.string().describe('What it was about.').meta({ example: 'staff' }),
    entityId: z.string().nullable().describe('Which one, where there is one.'),
    before: anyJson,
    after: anyJson,
    ip: z.string().nullable().describe('The address the request came from. Null for a job, which has none.'),
    createdAt: z.string().describe('When, in UTC. Cairo is for reading (`D12`).'),
  })
  .meta({
    id: 'AuditRow',
    example: {
      id: '019396aa-0000-7000-8000-00000000a0d1',
      actorType: 'staff',
      actorId: '019396aa-0000-7000-8000-000000000001',
      actorName: 'Omar Hassan',
      action: 'staff.disable',
      entity: 'staff',
      entityId: '019396aa-0000-7000-8000-000000000007',
      before: { status: 'active' },
      after: { status: 'disabled', sessionsEnded: 2 },
      ip: '41.33.12.9',
      createdAt: '2026-12-29T09:15:42.123Z',
    },
  });

/**
 * One page of the log.
 *
 * **There is no total and no page count**, and that is the decision rather than an omission:
 * `count(*)` with these filters is a scan of the biggest table in the database, re-run on every
 * page, to print a number nobody acts on. `nextCursor` answers the question a reader of a log
 * actually asks, which is *older*.
 */
export const auditLogResponseSchema = z
  .object({
    rows: z.array(auditRowSchema).describe('Newest first.'),
    nextCursor: z
      .string()
      .nullable()
      .describe('Pass this back as `cursor` for the next, older page. Null at the end of the log.'),
  })
  .meta({ id: 'AuditPage' });

export type AuditLogResponseDto = z.infer<typeof auditLogResponseSchema>;

/** The page as it is sent: the instants as ISO strings, and nothing added. */
export const auditLogBody = (page: AuditLogPage): AuditLogResponseDto => ({
  rows: page.rows.map((row) => ({
    ...row,
    createdAt: row.createdAt.toISOString(),
  })),
  nextCursor: page.nextCursor,
});
