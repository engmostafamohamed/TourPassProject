import { describe, expect, it } from 'vitest';

import { encodeCursor } from '../../domain/audit-cursor.js';
import { AUDIT_MAX_PAGE_SIZE, AUDIT_PAGE_SIZE, whereFrom } from './audit-log.query.js';

const at = new Date('2026-12-29T09:15:42.123Z');

/**
 * `whereFrom` is tested on its own, and the query itself in
 * `test/integration/view-the-audit-log.int-spec.ts`.
 *
 * The reason is the one this repository has recorded four times: **a test double is only worth
 * having if it is wrong in the same places the real thing is.** A fake Prisma here would be asked
 * for `findMany` and would answer whatever the test put in it, so every claim worth making about
 * this query — that the keyset really walks, that a filter really narrows, that the second read
 * really puts a name beside the right actor — would be a claim about the fake. The clause it
 * sends is a value, so that half can be checked honestly.
 */
describe('TP-75 what narrows the audit log', () => {
  it('asks for everything when nothing is set', () => {
    expect(whereFrom({})).toEqual({});
  });

  it('filters by staff member, which is the criterion', () => {
    expect(whereFrom({ actorType: 'staff', actorId: 'a-staff-id' })).toEqual({
      actorType: 'staff',
      actorId: 'a-staff-id',
    });
  });

  it('filters by action and by entity separately', () => {
    expect(whereFrom({ action: 'staff.disable' })).toEqual({ action: 'staff.disable' });
    expect(whereFrom({ entity: 'staff' })).toEqual({ entity: 'staff' });
  });

  it('filters down to one thing, which is what an entity history is', () => {
    expect(whereFrom({ entity: 'booking', entityId: 'b1' })).toEqual({
      entity: 'booking',
      entityId: 'b1',
    });
  });

  it.each([
    ['from alone', { from: at }, { gte: at }],
    ['to alone', { to: at }, { lte: at }],
    ['both', { from: at, to: at }, { gte: at, lte: at }],
  ])('filters by date with %s', (_what, filter, expected) => {
    expect(whereFrom(filter)).toEqual({ createdAt: expected });
  });

  it('walks the keyset as the two cases PostgreSQL would compare', () => {
    // (createdAt, id) < (cursor.createdAt, cursor.id): an older instant, or the same instant and
    // a lower id. The second case is the whole reason the cursor carries an id at all — without
    // it, two rows written in one transaction share a millisecond and a page repeats or skips.
    expect(whereFrom({ cursor: { createdAt: at, id: 'row-7' } })).toEqual({
      OR: [{ createdAt: { lt: at } }, { createdAt: at, id: { lt: 'row-7' } }],
    });
  });

  it('keeps the cursor and the filters in one clause', () => {
    const where = whereFrom({ entity: 'staff', from: at, cursor: { createdAt: at, id: 'row-7' } });

    expect(where.entity).toBe('staff');
    expect(where.createdAt).toEqual({ gte: at });
    expect(where.OR).toHaveLength(2);
  });

  it('never searches the before and after columns', () => {
    // They are jsonb holding whole rows, so a text search over them is a sequential scan of the
    // biggest table in the database offered to the reader as a feature. There is no filter for
    // them, and this asserts that staying true: every key the clause can carry is an indexed one.
    const where = whereFrom({
      actorType: 'staff',
      actorId: 'a',
      action: 'staff.disable',
      entity: 'staff',
      entityId: 'b',
      from: at,
      to: at,
      cursor: { createdAt: at, id: 'c' },
    });

    expect(Object.keys(where).sort()).toEqual([
      'OR',
      'action',
      'actorId',
      'actorType',
      'createdAt',
      'entity',
      'entityId',
    ]);
  });

  it('has a page size with a ceiling over it', () => {
    expect(AUDIT_PAGE_SIZE).toBeLessThanOrEqual(AUDIT_MAX_PAGE_SIZE);
    expect(AUDIT_PAGE_SIZE).toBeGreaterThan(0);
  });

  it('encodes a cursor the clause can be rebuilt from', () => {
    expect(typeof encodeCursor({ createdAt: at, id: 'c' })).toBe('string');
  });
});
