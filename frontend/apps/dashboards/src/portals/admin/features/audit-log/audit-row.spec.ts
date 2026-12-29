import { describe, expect, it } from 'vitest';

import { diffRows, REDACTED, whoReads } from './audit-row';

/**
 * `UC-S23` criterion 2: the before and the after, with sensitive fields masked.
 *
 * `before` and `after` are arbitrary `jsonb`, so this is the one piece of the screen with real
 * logic in it — which keys to show, and what each side has to say about each of them. Three
 * answers, and keeping them apart is the point: a key that is **absent** from one side is not a
 * key whose value is empty, and a key whose value was **masked** on the way in is neither.
 */

describe('TP-75: diffRows', () => {
  it('takes the union of both sides, in a stable order', () => {
    const rows = diffRows({ status: 'held', seats: 2 }, { status: 'cancelled', reason: 'hold_expired' });

    expect(rows.map((row) => row.key)).toEqual(['reason', 'seats', 'status']);
  });

  it('marks only what actually changed', () => {
    const rows = diffRows({ status: 'held', seats: 2 }, { status: 'cancelled', seats: 2 });

    expect(rows.find((row) => row.key === 'status')?.changed).toBe(true);
    expect(rows.find((row) => row.key === 'seats')?.changed).toBe(false);
  });

  it('tells an absent key from a key whose value is empty', () => {
    // Both would print as nothing, and they are different facts: one says the field was cleared,
    // the other that this side of the change never carried it.
    expect(diffRows({ ip: '' }, {})).toEqual([
      { key: 'ip', before: { kind: 'value', text: '' }, after: { kind: 'absent' }, changed: true },
    ]);
  });

  it('marks a masked value rather than printing the marker as the value', () => {
    const rows = diffRows(null, { email: 'mariam@tourpass.test', passwordHash: REDACTED });

    expect(rows.find((row) => row.key === 'passwordHash')?.after).toEqual({ kind: 'masked' });
    expect(rows.find((row) => row.key === 'email')?.after).toEqual({
      kind: 'value',
      text: 'mariam@tourpass.test',
    });
  });

  it('treats a key masked on both sides as unchanged, because nobody can say otherwise', () => {
    // Two different secrets both read `[redacted]`, so claiming they are the same would be a
    // guess — but claiming they changed would be one too, and the second is the more alarming
    // guess to put in front of a reader tracing an incident.
    const rows = diffRows({ totpSecretEncrypted: REDACTED }, { totpSecretEncrypted: REDACTED });

    expect(rows).toEqual([
      { key: 'totpSecretEncrypted', before: { kind: 'masked' }, after: { kind: 'masked' }, changed: false },
    ]);
  });

  it('prints a nested value as JSON rather than flattening it into a path', () => {
    const rows = diffRows(null, { travellers: [{ fullName: 'Nadia Farouk' }] });

    expect(rows[0]).toEqual({
      key: 'travellers',
      before: { kind: 'absent' },
      after: { kind: 'value', text: '[{"fullName":"Nadia Farouk"}]' },
      changed: true,
    });
  });

  it('has nothing to show when the entry records no values', () => {
    expect(diffRows(null, null)).toEqual([]);
  });

  it('has nothing to show for a value that is not an object', () => {
    // `before`/`after` are `jsonb`, so a caller could store a string or a number. Nothing in
    // this product does, and a one-column table of `"held"` would read as a key called nothing.
    expect(diffRows('held', 42)).toEqual([]);
  });
});

describe('TP-75: whoReads', () => {
  const t = (key: string) => key;

  it('names the person when we still hold the name', () => {
    expect(whoReads({ actorType: 'staff', actorName: 'Nadia Farouk' }, t)).toBe('Nadia Farouk');
  });

  it('names the product itself for a job, which never has a name', () => {
    expect(whoReads({ actorType: 'system', actorName: null }, t)).toBe('audit.actor.system');
  });

  it('says the account is gone rather than rendering a blank', () => {
    // The log keeps no foreign key to the actor on purpose, so a row outlives the account. A
    // blank here would read as a bug in the page rather than as a fact about the row.
    expect(whoReads({ actorType: 'staff', actorName: null }, t)).toBe('audit.actor.staff');
  });

  it('still names the product for a job, whatever name a row carries', () => {
    // `system` has no account to hold a name, so a name on such a row is somebody else's mistake
    // and not something to print as the author of a change.
    expect(whoReads({ actorType: 'system', actorName: 'Whoever' }, t)).toBe('audit.actor.system');
  });
});
