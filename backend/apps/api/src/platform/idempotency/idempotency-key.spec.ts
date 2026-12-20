import { isDomainError } from '@tourpass/shared';
import { describe, expect, it } from 'vitest';

import { IDEMPOTENCY_KEY_MAX, IDEMPOTENCY_KEY_MIN, idempotencyKeyFrom } from './idempotency-key.js';

/** `TP-93`. The header rule, which used to live inside one controller. */

/** The code it refused with, or a failure saying it accepted the header. */
function refusalOf(header: string | undefined): string {
  try {
    idempotencyKeyFrom(header);
  } catch (error) {
    if (!isDomainError(error)) throw error;
    return error.code;
  }
  throw new Error('it accepted the header');
}

describe('TP-93: the Idempotency-Key header', () => {
  it('takes a key of a usable length', () => {
    expect(idempotencyKeyFrom('0f8c3a2e-7b1d-4a9f-8c6e-2d5a1b3c4d5e')).toBe(
      '0f8c3a2e-7b1d-4a9f-8c6e-2d5a1b3c4d5e',
    );
  });

  it('trims it, because a header picks up whitespace on its way', () => {
    expect(idempotencyKeyFrom('  abcdefgh  ')).toBe('abcdefgh');
  });

  it.each([
    ['nothing at all', undefined],
    ['an empty header', ''],
    ['whitespace', '      '],
    ['too short by one', 'a'.repeat(IDEMPOTENCY_KEY_MIN - 1)],
    ['too long by one', 'a'.repeat(IDEMPOTENCY_KEY_MAX + 1)],
  ])('refuses %s', (_what, header) => {
    expect(refusalOf(header)).toBe('VALIDATION_FAILED');
  });

  it.each([IDEMPOTENCY_KEY_MIN, IDEMPOTENCY_KEY_MAX])('accepts exactly %i characters', (length) => {
    // Both ends inclusive. An off-by-one here refuses a caller who read the documentation.
    expect(idempotencyKeyFrom('a'.repeat(length))).toHaveLength(length);
  });

  it('says what to send instead of only that something was wrong', () => {
    try {
      idempotencyKeyFrom(undefined);
    } catch (error) {
      expect((error as Error).message).toContain('Idempotency-Key');
      expect((error as Error).message).toContain(String(IDEMPOTENCY_KEY_MIN));
    }
  });
});
