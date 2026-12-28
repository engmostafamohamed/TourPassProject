import { describe, expect, it } from 'vitest';

import { MAX_ARRAY, MAX_DEPTH, REDACTED, REDACTED_KEY_PARTS, isSecretKey, redact } from './redaction.js';

/**
 * `TP-461`: what never reaches `audit_log.before` or `audit_log.after`.
 *
 * This is the one file in the audit module where a mistake is not recoverable. A missing row can
 * be written again; a secret written into a table designed to be kept for years is in every
 * backup from that moment on (Law 151 of 2020). So the list is tested by **naming the real
 * fields this product holds**, not by a made-up `{ password: 'x' }` — a test that only proves
 * the obvious case is how a list grows a hole.
 */
describe('isSecretKey', () => {
  // Every name here is a real column or request field in this repository, read out of
  // `apps/api/prisma/schema/*.prisma` and the portals' DTOs rather than invented. A list tested
  // only against `{ password: 'x' }` proves the obvious case and nothing about the holes.
  it.each([
    'passwordHash', // customers, staff
    'password_hash', // the same column, as the database spells it
    'PasswordHash', // and as a careless caller spells it
    'tokenHash', // customer_sessions, staff_sessions, login_tokens
    'offerTokenHash', // waitlist_entries (TP-78)
    'totpSecretEncrypted', // staff (UC-S01)
    'numberEncrypted', // customer_documents — a passport number
    'passportNumber',
    'iban',
    'swiftCode',
    'cardNumber',
    'cvv',
    'signature', // Paymob's callback HMAC
    'hmac',
    'authorization',
    'cookie',
    'otp',
  ])('keeps %s out', (key) => {
    expect(isSecretKey(key)).toBe(true);
  });

  // And these go through, because a log with nothing in it is a log nobody reads.
  it.each([
    'reference',
    'amountMinor',
    'email',
    'emailHash', // sign_in_attempts — the schema itself calls it "a fingerprint, not a secret"
    'documentId', // booking_travellers — a UUID pointing at the encrypted row, not the number
    'code', // a currency, a voucher, an error, a programme type — see the note in redaction.ts
    'firstName',
    'slug',
    'status',
    'bookingId',
  ])('lets %s through', (key) => {
    expect(isSecretKey(key)).toBe(false);
  });

  it('ignores case, underscores and hyphens, because one field is spelt three ways in this repo', () => {
    expect(isSecretKey('PASSWORD')).toBe(true);
    expect(isSecretKey('password_hash')).toBe(true);
    expect(isSecretKey('password-hash')).toBe(true);
  });
});

describe('redact', () => {
  it('replaces the value and keeps the key, so a reader knows the field was there', () => {
    expect(redact({ email: 'nadia@example.test', passwordHash: '$argon2id$...' })).toEqual({
      email: 'nadia@example.test',
      passwordHash: REDACTED,
    });
  });

  it('reaches a secret nested inside a request body', () => {
    const body = { lead: { fullName: 'Nadia Farouk', passport: 'A1234567' }, adults: 2 };

    expect(redact(body)).toEqual({ lead: { fullName: 'Nadia Farouk', passport: REDACTED }, adults: 2 });
  });

  it('reaches one inside an array of travellers', () => {
    const body = { travellers: [{ fullName: 'Omar', passportNumber: 'B7654321' }] };

    expect(redact(body)).toEqual({ travellers: [{ fullName: 'Omar', passportNumber: REDACTED }] });
  });

  it('turns undefined into null, because a dropped key reads as a field nobody sent', () => {
    expect(redact(undefined)).toBeNull();
    expect(redact({ note: undefined })).toEqual({ note: null });
  });

  it('writes a date as the string a reader can compare, not as an empty object', () => {
    expect(redact({ at: new Date('2026-12-28T10:00:00.000Z') })).toEqual({
      at: '2026-12-28T10:00:00.000Z',
    });
  });

  it('writes a bigint as text, because JSON.stringify throws on one inside the transaction', () => {
    expect(redact({ rows: 9007199254740993n })).toEqual({ rows: '9007199254740993' });
  });

  it('stops at MAX_DEPTH instead of walking a structure nobody will read', () => {
    let deep: unknown = { leaf: true };
    for (let i = 0; i < MAX_DEPTH + 2; i += 1) deep = { down: deep };

    expect(JSON.stringify(redact(deep))).toContain('[too deep]');
  });

  it('cuts a long array short and says how much it left', () => {
    const redacted = redact(Array.from({ length: MAX_ARRAY + 7 }, (_, i) => i)) as unknown[];

    expect(redacted).toHaveLength(MAX_ARRAY + 1);
    expect(redacted.at(-1)).toBe('[7 more]');
  });

  it.each([
    [Number.NaN, 'NaN'],
    [Number.POSITIVE_INFINITY, 'Infinity'],
  ])('writes %s as text, because jsonb refuses it', (value, text) => {
    // PostgreSQL refuses both outright, so a figure that came out wrong would take down the row
    // about the change rather than recording it.
    expect(redact({ totalMinor: value })).toEqual({ totalMinor: text });
  });

  it('writes anything that is not data as a marker, not as a dropped key', () => {
    expect(redact({ onDone: () => undefined, tag: Symbol('x') })).toEqual({
      onDone: '[not data]',
      tag: '[not data]',
    });
  });

  it('survives a cycle rather than throwing while a row is being written', () => {
    const cyclic: Record<string, unknown> = { name: 'loop' };
    cyclic.self = cyclic;

    expect(() => JSON.stringify(redact(cyclic))).not.toThrow();
  });

  it('has a list that is read, not decorative', () => {
    // If somebody empties the list, every test above that asserts REDACTED fails — but a reader
    // of this file should see the claim stated as well as implied.
    expect(REDACTED_KEY_PARTS.length).toBeGreaterThan(10);
    expect(REDACTED_KEY_PARTS).toContain('password');
  });
});
