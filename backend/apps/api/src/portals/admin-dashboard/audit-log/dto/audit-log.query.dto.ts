import {
  AUDIT_ACTION,
  AUDIT_ACTOR_TYPES,
  AUDIT_ENTITY,
  AUDIT_MAX_PAGE_SIZE,
  AUDIT_PAGE_SIZE,
} from '../../../../modules/audit/index.js';
import { z } from 'zod';

/**
 * What `GET /audit` accepts (`UC-S23` criterion 1).
 *
 * The four filters the criterion names, and **nothing that is not an indexed column**. Each one
 * carries its own `.describe()`, because that sentence is the whole of what a reader of the
 * contract gets — `openapi.contract.spec.ts` fails a parameter without one, after `TP-439`'s
 * second pass found fourteen of twenty-three were bare names.
 *
 * `action` and `entity` are **exact**, not a search. A menu of the actions that exist would be
 * `SELECT DISTINCT action` over the biggest table in the database, and a hand-written list of
 * every action the code can write would be a second place to keep in step with the call sites
 * with nothing to notice when it drifted. Both are validated against the same patterns the
 * writer uses, so a filter that could never match any row is refused rather than answered with
 * an empty page.
 */
export const auditLogQuerySchema = z.object({
  actorType: z
    .enum(AUDIT_ACTOR_TYPES)
    .optional()
    .describe('Who did it: `staff`, `customer`, `agent` or `system` (a job).')
    .meta({ example: 'staff' }),
  actorId: z
    .uuid()
    .optional()
    .describe('One person, by id — the criterion\'s "filter by staff member". Use with `actorType`.'),
  action: z
    .string()
    .regex(AUDIT_ACTION, 'an action is lower case and dotted, such as staff.disable')
    .optional()
    .describe('Exactly one action, as a row reports it.')
    .meta({ example: 'staff.disable' }),
  entity: z
    .string()
    .regex(AUDIT_ENTITY, 'an entity is one lower-case word, such as booking')
    .optional()
    .describe('What the action was about, in the singular.')
    .meta({ example: 'staff' }),
  entityId: z
    .string()
    .max(64)
    .optional()
    .describe("One thing, by its id: with `entity`, this is that thing's own history."),
  from: z.iso
    .datetime({ offset: true })
    .optional()
    .describe('Only rows from this instant onwards, inclusive. ISO 8601, with its offset.')
    .meta({ example: '2026-12-01T00:00:00+02:00' }),
  to: z.iso
    .datetime({ offset: true })
    .optional()
    .describe('Only rows up to this instant, inclusive.')
    .meta({ example: '2026-12-31T23:59:59+02:00' }),
  limit: z.coerce
    .number()
    .int()
    .min(1)
    .max(AUDIT_MAX_PAGE_SIZE)
    .optional()
    .describe(`How many rows, at most ${String(AUDIT_MAX_PAGE_SIZE)}. Default ${String(AUDIT_PAGE_SIZE)}.`),
  cursor: z
    .string()
    .max(200)
    .optional()
    .describe(
      'Where to carry on from: the `nextCursor` of the page before. It is opaque — hand back ' +
        'what this endpoint gave you and nothing else. There is no page number, because the ' +
        'log is written to while it is being read: offset paging would show the same row ' +
        'twice as new ones arrive.',
    ),
});
// No `.meta({ id })`: a query string is a list of parameters and never a model, and naming it
// makes `jsonSchema` answer with a `$ref` that `ApiQueriesFrom` cannot read — which published
// this operation with eight filters and an empty `parameters` list. It throws on that now.

export type AuditLogQueryDto = z.infer<typeof auditLogQuerySchema>;
