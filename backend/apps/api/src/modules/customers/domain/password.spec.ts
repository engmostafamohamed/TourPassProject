import { isDomainError } from '@tourpass/shared';
import { describe, expect, it } from 'vitest';

import { assertPasswordAllowed, MAX_PASSWORD_LENGTH, MIN_PASSWORD_LENGTH } from './password.js';

/** What the thrown error actually says, since the client reads both the code and the field. */
function refusalOf(password: string): { code: string; path: unknown } {
  try {
    assertPasswordAllowed(password);
  } catch (error) {
    if (!isDomainError(error)) throw error;
    const fields = error.details?.['fields'] as { path: string }[] | undefined;
    return { code: error.code, path: fields?.[0]?.path };
  }
  throw new Error(`${JSON.stringify(password)} was accepted`);
}

describe('assertPasswordAllowed', () => {
  it('accepts eight characters', () => {
    expect(() => assertPasswordAllowed('a'.repeat(MIN_PASSWORD_LENGTH))).not.toThrow();
  });

  it('refuses seven', () => {
    expect(refusalOf('a'.repeat(MIN_PASSWORD_LENGTH - 1))).toEqual({
      code: 'VALIDATION_FAILED',
      path: 'password',
    });
  });

  it('refuses an empty password', () => {
    expect(refusalOf('').code).toBe('VALIDATION_FAILED');
  });

  it('refuses one longer than the bound, and accepts one exactly at it', () => {
    expect(() => assertPasswordAllowed('a'.repeat(MAX_PASSWORD_LENGTH))).not.toThrow();
    expect(refusalOf('a'.repeat(MAX_PASSWORD_LENGTH + 1)).code).toBe('VALIDATION_FAILED');
  });

  it('asks for nothing but length: no digit, no symbol, no mixed case', () => {
    // Deliberate, and the test is here so that adding a composition rule has to argue with it.
    // NIST SP 800-63B dropped them in 2017: they produce `Password1!` and a sticky note.
    expect(() => assertPasswordAllowed('aaaaaaaa')).not.toThrow();
    expect(() => assertPasswordAllowed('the nile is long')).not.toThrow();
    expect(() => assertPasswordAllowed('كلمة السر بالعربي')).not.toThrow();
  });
});
