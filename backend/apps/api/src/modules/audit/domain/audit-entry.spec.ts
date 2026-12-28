import { describe, expect, it } from 'vitest';

import { AuditActorType as PrismaAuditActorType } from '../../../generated/prisma/enums.js';
import { AUDIT_ACTOR_TYPES, type AuditEntry, assertAuditEntry } from './audit-entry.js';

function entry(over: Partial<AuditEntry> = {}): AuditEntry {
  return {
    actor: { type: 'staff', id: '0193f0a0-0000-7000-8000-000000000001' },
    action: 'booking.cancel',
    entity: 'booking',
    ...over,
  };
}

describe('AUDIT_ACTOR_TYPES', () => {
  // The guard `booking.spec.ts` and `pricing-rules.spec.ts` already carry. A domain list that
  // copies a database enum is the `TP-33` fault waiting to happen: add a member to one and not
  // the other, and the code type-checks while the column refuses the value.
  it('is exactly the database enum', () => {
    expect([...AUDIT_ACTOR_TYPES].sort()).toEqual(Object.values(PrismaAuditActorType).sort());
  });

  it('includes system, because a job is an actor with no id', () => {
    expect(AUDIT_ACTOR_TYPES).toContain('system');
  });
});

describe('assertAuditEntry', () => {
  it('accepts an entry a reader can find again', () => {
    expect(() => assertAuditEntry(entry())).not.toThrow();
  });

  it.each(['staff.sign-in', 'payment.reconcile-mismatch', 'programme.day.update'])('accepts %s', (action) => {
    expect(() => assertAuditEntry(entry({ action, entity: action.split('.')[0] }))).not.toThrow();
  });

  it.each([
    ['Booking.Cancel', 'upper case'],
    ['booking cancel', 'a space'],
    ['booking', 'no verb'],
    ['booking.', 'an empty verb'],
    ['.cancel', 'no entity'],
    ['booking..cancel', 'an empty part'],
  ])('refuses %s (%s)', (action) => {
    expect(() => assertAuditEntry(entry({ action }))).toThrow(/is not an audit action/u);
  });

  it.each(['Booking', 'booking.note', 'booking_note', ''])('refuses the entity %s', (entity) => {
    expect(() => assertAuditEntry(entry({ entity }))).toThrow(/is not an audit entity/u);
  });

  // The check worth having. `UC-S23` filters by action and by entity separately, so a row whose
  // action belongs to another entity is found by neither search where the reader expects it.
  it('refuses an action that belongs to another entity', () => {
    expect(() => assertAuditEntry(entry({ entity: 'payment', action: 'booking.refund' }))).toThrow(
      /does not belong to entity "payment"/u,
    );
  });

  it('is not fooled by an entity that is merely a prefix of the action', () => {
    // `book` is a prefix of `booking.cancel`, and the action does not belong to it: without the
    // dot in the comparison this passes, and the two filters disagree exactly as above.
    expect(() => assertAuditEntry(entry({ entity: 'book', action: 'booking.cancel' }))).toThrow(
      /does not belong to entity "book"/u,
    );
  });

  it('checks the entity before the action, so the first message names the deeper mistake', () => {
    expect(() => assertAuditEntry(entry({ entity: 'Booking', action: 'Booking.Cancel' }))).toThrow(
      /is not an audit entity/u,
    );
  });
});
