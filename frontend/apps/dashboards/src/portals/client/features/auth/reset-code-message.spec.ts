import { ApiError } from '@tourpass/api-client';
import { authControllerSetNewPasswordBodyCodeRegExp } from '@tourpass/api-client/client/zod';
import { describe, expect, it } from 'vitest';

import ar from '@/platform/i18n/ar.json';
import en from '@/platform/i18n/en.json';

import { RESET_CODE_LENGTH } from './paths';
import { RESET_CODE_MESSAGE_KEYS, resetCodeMessageKey } from './reset-code-message';

/**
 * `TP-425`. Which sentence a refused code earns.
 *
 * **`messages.spec.ts` cannot see any of these keys**, because the form writes
 * `t(resetCodeMessageKey(error))` — neither a literal nor a template, so the catalogue guard is
 * blind to all of them and a missing one would print `errors.resetCodeExpired` on a live page in
 * the one language nobody checked. That is exactly what `TP-46` found with the voucher messages,
 * and the answer is the same: the map is data, so read it against both catalogues directly.
 */

/** The error body as the API sends it, so the double cannot be the wrong shape (`CLAUDE.md`). */
function refusal(details?: Record<string, unknown>): ApiError {
  return new ApiError({
    code: 'RESET_CODE_INVALID',
    status: 401,
    title: 'That code does not match a reset request for that address.',
    details,
    requestId: 'req_1',
  });
}

/** A field problem in `D51`'s one shape. */
const field = (path: string, reason: string) => ({ path, reason, message: 'for the developer' });

describe('TP-425: the sentence a refused reset code earns', () => {
  it('names the reason when the server named one', () => {
    expect(resetCodeMessageKey(refusal({ fields: [field('code', 'expired')] }))).toBe(
      'errors.resetCodeExpired',
    );
    expect(resetCodeMessageKey(refusal({ fields: [field('code', 'already_used')] }))).toBe(
      'errors.resetCodeAlreadyUsed',
    );
    expect(resetCodeMessageKey(refusal({ fields: [field('code', 'too_many_attempts')] }))).toBe(
      'errors.resetCodeTooManyAttempts',
    );
  });

  it('falls back to the bare refusal when it did not', () => {
    // An unknown address, an address that never asked and a wrong code all arrive with no
    // details at all — one answer, so the form cannot be asked which addresses have an account.
    expect(resetCodeMessageKey(refusal())).toBe('errors.RESET_CODE_INVALID');
    expect(resetCodeMessageKey(refusal({ fields: [] }))).toBe('errors.RESET_CODE_INVALID');
  });

  it('reads only a reason about the code', () => {
    // A reason about some other field is not a reason about this one.
    expect(resetCodeMessageKey(refusal({ fields: [field('password', 'expired')] }))).toBe(
      'errors.RESET_CODE_INVALID',
    );
  });

  it('survives details that are not the shape it expects', () => {
    expect(resetCodeMessageKey(refusal({ fields: 'nonsense' }))).toBe('errors.RESET_CODE_INVALID');
    expect(resetCodeMessageKey(new Error('the network'))).toBe('errors.UNKNOWN');
  });

  it('has words for every reason, in both languages', () => {
    for (const key of RESET_CODE_MESSAGE_KEYS) {
      const name = key.replace('errors.', '');

      expect(Object.keys(en.errors), `${key} in English`).toContain(name);
      expect(Object.keys(ar.errors), `${key} in Arabic`).toContain(name);
    }
  });

  it('tells each of the four refusals apart, so nobody retypes a dead code', () => {
    const sentences = [...RESET_CODE_MESSAGE_KEYS, 'errors.RESET_CODE_INVALID'].map(
      (key) => en.errors[key.replace('errors.', '') as keyof typeof en.errors],
    );

    expect(new Set(sentences).size).toBe(sentences.length);
  });
});

describe('TP-425: the code the form asks for', () => {
  it('is as long as the pattern the server validates against', () => {
    // `RESET_CODE_LENGTH` is typed out, because `maxLength` on an input wants a number. This is
    // what stops it drifting from the contract's own `^\d{6}$`.
    expect(authControllerSetNewPasswordBodyCodeRegExp.test('1'.repeat(RESET_CODE_LENGTH))).toBe(true);
    expect(authControllerSetNewPasswordBodyCodeRegExp.test('1'.repeat(RESET_CODE_LENGTH + 1))).toBe(false);
    expect(authControllerSetNewPasswordBodyCodeRegExp.test('1'.repeat(RESET_CODE_LENGTH - 1))).toBe(false);
  });

  it('keeps a leading zero, which is the whole reason it is a string', () => {
    expect(authControllerSetNewPasswordBodyCodeRegExp.test('004271')).toBe(true);
  });
});
