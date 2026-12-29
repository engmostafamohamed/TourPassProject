import type { AuditRow } from './api.js';

/**
 * How one row of the activity log reads: who did it, and what changed (`UC-S23` criterion 2).
 *
 * Pure, and in its own file rather than beside the components that draw it — a helper exported
 * from a component module breaks fast refresh, which is the reading `TP-425` already took for
 * `handed-email.ts`. It is also the half worth testing on its own: `before` and `after` are
 * arbitrary `jsonb`, so which keys to show and what each side has to say about each of them is
 * the only real logic on this screen.
 */

export const REDACTED = '[redacted]';

/**
 * Before against after (`UC-S23` criterion 2).
 *
 * **It is not a form and it cannot be one.** `before` and `after` are arbitrary `jsonb` — whole
 * rows and whole request bodies — so there is no field list to lay out. What a reader needs is
 * the answer to *what changed*, so this lists the union of the keys, marks the ones that differ,
 * and prints the rest for context.
 *
 * **A masked value says so.** The backend replaces a secret with `[redacted]` **when the row is
 * written**, never on the way out, so the string really is what is stored — and this prints it as
 * a marked cell rather than as a quoted value, because a reader must not be left wondering
 * whether a password really was the eleven characters `[redacted]`. A key that is simply absent
 * is a field nobody sent, and that is a different fact.
 */

/** What one side of one field has to say: nothing at all, a masked value, or a value. */
export type Shown = { kind: 'absent' } | { kind: 'masked' } | { kind: 'value'; text: string };

export interface DiffRow {
  key: string;
  before: Shown;
  after: Shown;
  changed: boolean;
}

/**
 * The union of both sides' keys, in a stable order, each marked as changed or not.
 *
 * **One level deep, and nested values printed as JSON.** Flattening `travellers[0].fullName` into
 * a path would read well for one shape and badly for the next; a reader who needs that detail
 * reads the value. A log is for finding out what happened, not for browsing a row.
 */
export function diffRows(before: unknown, after: unknown): DiffRow[] {
  const left = asRecord(before);
  const right = asRecord(after);
  if (left === null && right === null) return [];

  const keys = [...new Set([...Object.keys(left ?? {}), ...Object.keys(right ?? {})])].sort();

  return keys.map((key) => {
    const a = shown(left, key);
    const b = shown(right, key);

    return { key, before: a, after: b, changed: !same(a, b) };
  });
}

const asRecord = (value: unknown): Record<string, unknown> | null =>
  typeof value === 'object' && value !== null && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : null;

function shown(record: Record<string, unknown> | null, key: string): Shown {
  if (record === null || !Object.hasOwn(record, key)) return { kind: 'absent' };

  const value = record[key];
  if (value === REDACTED) return { kind: 'masked' };

  return { kind: 'value', text: typeof value === 'string' ? value : JSON.stringify(value) };
}

const same = (a: Shown, b: Shown): boolean =>
  a.kind === b.kind && (a.kind !== 'value' || a.text === (b as { text: string }).text);

/**
 * Who did it, as a person reads it.
 *
 * Three cases, and each is a different fact. A name is somebody we still hold; `system` is a job
 * and has no name to hold; and a staff actor with **no** name is somebody whose account has since
 * been deleted — the log keeps no foreign key to the actor on purpose, so that a row outlives
 * them. Printing a blank for the third would read as a bug.
 */
export function whoReads(row: Pick<AuditRow, 'actorName' | 'actorType'>, t: (key: string) => string): string {
  if (row.actorType === 'system') return t('audit.actor.system');
  if (row.actorName !== null) return row.actorName;

  return t(`audit.actor.${row.actorType}`);
}
