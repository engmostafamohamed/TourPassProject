import { describe, expect, it } from 'vitest';

import {
  checkTotp,
  isTotpCode,
  newTotpSecret,
  TOTP_DIGITS,
  TOTP_PERIOD_SECONDS,
  TOTP_TOLERANCE_SECONDS,
  totpCodeFor,
  totpUri,
} from './totp.js';

/**
 * RFC 6238 Appendix B, the SHA-1 rows.
 *
 * The shared secret the RFC gives is the ASCII string `12345678901234567890`, which is
 * `GEZDGNBVGY3TQOJQGEZDGNBVGY3TQOJQ` in base32. The vectors are **eight** digits, so they are
 * asserted through `otplib` directly rather than through `totpCodeFor`, which is fixed at six.
 *
 * This matters more than any round-trip test in this file. `otplib` 13 takes `epoch` in
 * **seconds**, and passing milliseconds does not throw — it generates and verifies consistently
 * against a timestamp fifty-six thousand years out, so every round-trip here would pass while no
 * authenticator app on earth would match. Only a figure published by somebody else catches that.
 */
const RFC_6238_SECRET = 'GEZDGNBVGY3TQOJQGEZDGNBVGY3TQOJQ';
const RFC_6238_SHA1: ReadonlyArray<readonly [number, string]> = [
  [59, '94287082'],
  [1_111_111_109, '07081804'],
  [1_111_111_111, '14050471'],
  [1_234_567_890, '89005924'],
  [2_000_000_000, '69279037'],
  [20_000_000_000, '65353130'],
];

describe('the library this file wraps, against RFC 6238 Appendix B', () => {
  it.each(RFC_6238_SHA1)('reproduces the published code for T = %i', async (seconds, expected) => {
    const { generateSync, NobleCryptoPlugin, ScureBase32Plugin } = await import('otplib');

    const code = generateSync({
      secret: RFC_6238_SECRET,
      crypto: new NobleCryptoPlugin(),
      base32: new ScureBase32Plugin(),
      strategy: 'totp',
      digits: 8,
      period: TOTP_PERIOD_SECONDS,
      epoch: seconds,
    });

    expect(code).toBe(expected);
  });
});

describe('isTotpCode', () => {
  it('accepts exactly six digits', () => {
    expect(isTotpCode('000000')).toBe(true);
    expect(isTotpCode('123456')).toBe(true);
  });

  it.each(['12345', '1234567', '12345a', '', ' 123456', '123 456', '१२३४५६'])('refuses %o', (code) => {
    expect(isTotpCode(code)).toBe(false);
  });
});

describe('newTotpSecret', () => {
  it('is base32 and long enough for an authenticator app', () => {
    const secret = newTotpSecret();

    // 20 bytes of entropy is RFC 4226 §4's minimum, and 20 bytes is 32 base32 characters.
    expect(secret).toMatch(/^[A-Z2-7]{32}$/u);
  });

  it('is different every time', () => {
    expect(newTotpSecret()).not.toBe(newTotpSecret());
  });
});

describe('totpUri', () => {
  const secret = 'GEZDGNBVGY3TQOJQGEZDGNBVGY3TQOJQ';

  it('names the issuer in the label as well as the parameter', () => {
    const uri = totpUri({ email: 'nadia@tourpass.com', secret });

    expect(uri).toContain('otpauth://totp/TourPass:nadia%40tourpass.com?');
    expect(uri).toContain('issuer=TourPass');
  });

  it('puts the secret in the secret parameter and the address in the label', () => {
    // The two arguments are both strings, so the version that took them positionally type-checked
    // with them the wrong way round — and produced a QR code whose shared secret was the email.
    const uri = new URL(totpUri({ email: 'nadia@tourpass.com', secret }));

    expect(uri.searchParams.get('secret')).toBe(secret);
    expect(decodeURIComponent(uri.pathname)).toBe('/TourPass:nadia@tourpass.com');
  });

  it('states the algorithm, the digits and the period, so no app has to guess', () => {
    const uri = totpUri({ email: 'nadia@tourpass.com', secret });

    expect(uri).toContain('algorithm=SHA1');
    expect(uri).toContain(`digits=${String(TOTP_DIGITS)}`);
    expect(uri).toContain(`period=${String(TOTP_PERIOD_SECONDS)}`);
    expect(uri).toContain(`secret=${secret}`);
  });
});

describe('checkTotp', () => {
  const secret = newTotpSecret();
  const now = new Date('2026-12-29T10:00:00.000Z');
  const step = (at: Date): number => Math.floor(at.getTime() / 1000 / TOTP_PERIOD_SECONDS);

  it('accepts the code the app is showing, and says which step it was', () => {
    const result = checkTotp({ secret, code: totpCodeFor(secret, now), lastStep: null, now });

    expect(result).toEqual({ ok: true, step: step(now) });
  });

  it('refuses a code that is not six digits, before it checks anything', () => {
    expect(checkTotp({ secret, code: '1234', lastStep: null, now })).toEqual({
      ok: false,
      problem: 'malformed',
    });
  });

  it('refuses a wrong code', () => {
    const wrong = totpCodeFor(secret, now) === '000000' ? '111111' : '000000';

    expect(checkTotp({ secret, code: wrong, lastStep: null, now })).toEqual({
      ok: false,
      problem: 'wrong',
    });
  });

  it('refuses a code made for somebody else, which is the whole point of the secret', () => {
    const theirs = totpCodeFor(newTotpSecret(), now);

    expect(checkTotp({ secret, code: theirs, lastStep: null, now }).ok).toBe(false);
  });

  describe('clock drift', () => {
    const later = (seconds: number): Date => new Date(now.getTime() + seconds * 1000);

    it.each([-TOTP_TOLERANCE_SECONDS, 0, TOTP_TOLERANCE_SECONDS])(
      'forgives a clock %i seconds out',
      (offset) => {
        const code = totpCodeFor(secret, now);

        expect(checkTotp({ secret, code, lastStep: null, now: later(offset) }).ok).toBe(true);
      },
    );

    it.each([-2 * TOTP_TOLERANCE_SECONDS, 2 * TOTP_TOLERANCE_SECONDS])(
      'refuses a clock %i seconds out, because one step is all RFC 6238 §5.2 allows',
      (offset) => {
        const code = totpCodeFor(secret, now);

        expect(checkTotp({ secret, code, lastStep: null, now: later(offset) }).ok).toBe(false);
      },
    );

    it('reports the code\u2019s own step, not the step it was checked in', () => {
      const code = totpCodeFor(secret, now);

      // Verified a step late: the step stored must still be the code's, or the next genuine code
      // would be refused as already spent.
      const result = checkTotp({ secret, code, lastStep: null, now: later(TOTP_PERIOD_SECONDS) });

      expect(result).toEqual({ ok: true, step: step(now) });
    });
  });

  describe('a code that has already been spent', () => {
    it('is refused when its step is the one last used', () => {
      const code = totpCodeFor(secret, now);
      const first = checkTotp({ secret, code, lastStep: null, now });

      expect(first.ok).toBe(true);
      expect(first.ok && checkTotp({ secret, code, lastStep: first.step, now }).ok).toBe(false);
    });

    it('is refused, and does not throw, when the stored step is ahead of the window', () => {
      // A server whose clock went backwards — an NTP correction, a restored snapshot — leaves a
      // perfectly ordinary row from the future. `otplib` throws `AfterTimeStepRangeExceededError`
      // for it, which would be a 500 on the sign-in screen.
      const code = totpCodeFor(secret, now);

      expect(() => checkTotp({ secret, code, lastStep: step(now) + 5, now })).not.toThrow();
      expect(checkTotp({ secret, code, lastStep: step(now) + 5, now })).toEqual({
        ok: false,
        problem: 'wrong',
      });
    });

    it('does not block the next code', () => {
      const first = checkTotp({ secret, code: totpCodeFor(secret, now), lastStep: null, now });
      const next = new Date(now.getTime() + TOTP_PERIOD_SECONDS * 1000);

      expect(first.ok).toBe(true);
      expect(
        first.ok &&
          checkTotp({ secret, code: totpCodeFor(secret, next), lastStep: first.step, now: next }).ok,
      ).toBe(true);
    });
  });
});
