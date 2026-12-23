import { describe, expect, it } from 'vitest';

import {
  OutboxStatus as PrismaOutboxStatus,
  OutboxSubjectKind as PrismaOutboxSubjectKind,
  OutboxTemplate as PrismaOutboxTemplate,
} from '../../../generated/prisma/enums.js';
import { OUTBOX_STATUSES, OUTBOX_SUBJECT_KINDS, OUTBOX_TEMPLATES } from './template-key.js';

/**
 * The guard `booking.spec.ts` and `waitlist.spec.ts` put on their own lists, for the same reason:
 * a domain file that hand-copies a database enum is the `TP-33` fault waiting to happen — a list
 * that type-checks, reads correctly, and has quietly stopped matching what the column accepts.
 *
 * Both directions matter. A status the database has and this list does not is a row the code
 * cannot describe; one this list has and the database does not is a write that fails at run time.
 */
describe('the outbox vocabulary matches the database', () => {
  it('has every template the column accepts, and no more', () => {
    expect([...OUTBOX_TEMPLATES].sort()).toEqual(Object.values(PrismaOutboxTemplate).sort());
  });

  it('has every status the column accepts, and no more', () => {
    expect([...OUTBOX_STATUSES].sort()).toEqual(Object.values(PrismaOutboxStatus).sort());
  });

  it('has every subject kind the column accepts, and no more', () => {
    expect([...OUTBOX_SUBJECT_KINDS].sort()).toEqual(Object.values(PrismaOutboxSubjectKind).sort());
  });
});
