import { DomainError } from '@tourpass/shared';

/**
 * One row of the audit log, before anything is written.
 *
 * The table has existed since `TP-88` and nothing had ever written to it until `TP-461`. Three
 * things depend on it — `UC-S01`'s *"every sign-in is recorded"*, `UC-S02`'s *"every save is
 * recorded"* and `UC-J05`'s *"flagged for Finance"* — and `UC-S23` is the screen that reads it.
 */

/**
 * Who can appear in the log.
 *
 * Declared here rather than imported from the generated client, and asserted **equal** to the
 * database's own enum in the spec — the guard `booking.spec.ts` and `pricing-rules` already
 * carry. A domain file that copies a database enum and nothing checks is the `TP-33` fault
 * waiting to happen: a member added to one and not the other type-checks and is wrong.
 */
export const AUDIT_ACTOR_TYPES = ['staff', 'customer', 'agent', 'system'] as const;

export type AuditActorType = (typeof AUDIT_ACTOR_TYPES)[number];

/** Who did it. `system` is a job, and it is the only actor with no id (`audit.prisma`). */
export interface AuditActor {
  type: AuditActorType;
  /**
   * Deliberately **not** a foreign key, as the schema's own comment says: the log has to survive
   * the actor being deleted. A row whose actor is gone still says what happened.
   */
  id: string | null;
}

export interface AuditEntry {
  actor: AuditActor;
  /**
   * What happened, as `<entity>.<verb>`: `booking.cancel`, `staff.sign-in`,
   * `payment.reconcile-mismatch`.
   *
   * Lower case, dotted, and stable — **add one, never rename one**, for the same reason a
   * permission code is never renamed: it is written into rows that outlive the code that wrote
   * them, and a renamed action makes every older row unfindable.
   */
  action: string;
  /** The table or concept the action is about, in the singular: `booking`, `staff`, `payment`. */
  entity: string;
  /** Which one, where there is one. A sign-in has the actor; a settings change has none. */
  entityId?: string | null;
  /** What it looked like before. Null where there was nothing, or where nobody read it. */
  before?: unknown;
  /** What it looks like now. Null for an action that removed something. */
  after?: unknown;
  /** The caller's address, for `UC-S23`'s *"from which IP"*. Null for a job. */
  ip?: string | null;
}

/** `booking.cancel`, `staff.sign-in`, `payment.reconcile-mismatch`. Never `Booking.Cancel`. */
export const AUDIT_ACTION = /^[a-z][a-z0-9-]*(?:\.[a-z0-9-]+)+$/u;

/** `booking`, `staff`, `payment`. One word, lower case, no dots. */
export const AUDIT_ENTITY = /^[a-z][a-z0-9-]*$/u;

/**
 * Refuses an entry that cannot be read back usefully.
 *
 * Three checks, and the third is the one worth having. `UC-S23` filters by **action** and by
 * **entity** separately, so an action that does not begin with its own entity makes the two
 * filters disagree: `entity: 'payment'` with `action: 'booking.refund'` is a row that neither
 * search finds where the reader expects it. Enforcing `<entity>.<verb>` keeps them one fact.
 *
 * It throws rather than returning a problem, and that is deliberate: every caller writes this
 * with a literal, so a failure here is a programming mistake caught by the first test that runs
 * the path — not a condition a running system has to answer a user about.
 */
export function assertAuditEntry(entry: AuditEntry): void {
  if (!AUDIT_ENTITY.test(entry.entity)) {
    throw new DomainError('VALIDATION_FAILED', `"${entry.entity}" is not an audit entity.`);
  }

  if (!AUDIT_ACTION.test(entry.action)) {
    throw new DomainError('VALIDATION_FAILED', `"${entry.action}" is not an audit action.`);
  }

  if (!entry.action.startsWith(`${entry.entity}.`)) {
    throw new DomainError(
      'VALIDATION_FAILED',
      `Audit action "${entry.action}" does not belong to entity "${entry.entity}".`,
    );
  }
}
