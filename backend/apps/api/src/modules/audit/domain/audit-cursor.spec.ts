import { describe, expect, it } from 'vitest';

import { DomainError } from '@tourpass/shared';

import { type AuditCursor, decodeCursor, encodeCursor } from './audit-cursor.js';

const cursor: AuditCursor = {
  createdAt: new Date('2026-12-29T09:15:42.123Z'),
  id: '01a2c08b-e164-7265-a747-9cf5293d5ea2',
};

describe('TP-75 the cursor a page of the log starts at', () => {
  it('comes back as it went in', () => {
    const back = decodeCursor(encodeCursor(cursor));

    expect(back.createdAt.toISOString()).toBe('2026-12-29T09:15:42.123Z');
    expect(back.id).toBe(cursor.id);
  });

  it('keeps the millisecond, because two rows of one transaction share the second', () => {
    const a = encodeCursor(cursor);
    const b = encodeCursor({ ...cursor, createdAt: new Date('2026-12-29T09:15:42.124Z') });

    expect(a).not.toBe(b);
  });

  it('is opaque, so nothing reads a date or an id out of the address bar', () => {
    const raw = encodeCursor(cursor);

    expect(raw).not.toContain('2026');
    expect(raw).not.toContain(cursor.id);
    // base64url, so it survives a query string without escaping.
    expect(raw).toMatch(/^[\w-]+$/u);
  });

  it.each([
    ['empty', ''],
    ['not base64url at all', '!!!!'],
    ['one part', Buffer.from('2026-12-29T09:15:42.123Z', 'utf8').toString('base64url')],
    ['three parts', Buffer.from(`a|${cursor.id}|b`, 'utf8').toString('base64url')],
    ['a date that is not one', Buffer.from(`nonsense|${cursor.id}`, 'utf8').toString('base64url')],
    ['an id that is not a uuid', Buffer.from('2026-12-29T09:15:42.123Z|7', 'utf8').toString('base64url')],
  ])('refuses one that is %s', (_what, raw) => {
    // Every part is checked, because the ones that are not refused here are refused by
    // PostgreSQL halfway through the request: `new Date('nonsense')` is an Invalid Date and
    // `id: '7'` is not a uuid, and both reach the database as a 500 rather than a refusal.
    expect(() => decodeCursor(raw)).toThrow(DomainError);
  });

  it('refuses it as a field problem naming the cursor, not as a server fault', () => {
    try {
      decodeCursor('!!!!');
      expect.unreachable('a malformed cursor must be refused');
    } catch (error) {
      expect(error).toBeInstanceOf(DomainError);
      const problem = error as DomainError;
      expect(problem.code).toBe('VALIDATION_FAILED');
      expect(problem.details).toEqual({
        fields: [{ path: 'cursor', reason: 'malformed', message: expect.any(String) }],
      });
    }
  });
});
