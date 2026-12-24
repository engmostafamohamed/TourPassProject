import { describe, expect, it } from 'vitest';

import { LoginTokenChannel } from '../../../generated/prisma/enums.js';
import {
  RESET_CODES_PER_WINDOW,
  RESET_CODE_LENGTH,
  RESET_CODE_MAX_ATTEMPTS,
  RESET_CODE_MINUTES,
  newResetCode,
  resetCodeExpiry,
  resetCodeState,
  RESET_CODE_LOOKUP_MINUTES,
  resetLookupStart,
  resetWindowStart,
} from './reset-code.js';

const NOW = new Date('2026-12-24T10:00:00.000Z');

const token = (over: Partial<Parameters<typeof resetCodeState>[0]> = {}) => ({
  expiresAt: new Date('2026-12-24T10:10:00.000Z'),
  usedAt: null,
  attempts: 0,
  ...over,
});

describe('newResetCode', () => {
  it('is six digits', () => {
    for (let i = 0; i < 200; i += 1) {
      expect(newResetCode()).toMatch(/^\d{6}$/);
    }
  });

  it('keeps a leading zero, because 004271 is a code and 4271 is a different one', () => {
    // 10,000 draws over a million values: a leading zero appears in a tenth of them, so seeing
    // none would be a formatter that has dropped it rather than luck.
    const codes = Array.from({ length: 10_000 }, newResetCode);

    expect(codes.every((code) => code.length === RESET_CODE_LENGTH)).toBe(true);
    expect(codes.some((code) => code.startsWith('0'))).toBe(true);
  });

  it('does not repeat itself, which Math.random would eventually be caught doing', () => {
    const codes = new Set(Array.from({ length: 500 }, newResetCode));

    // 500 draws from a million: a couple of collisions is ordinary, a handful is not.
    expect(codes.size).toBeGreaterThan(495);
  });
});

describe('resetCodeExpiry', () => {
  it('is fifteen minutes after it was made', () => {
    expect(resetCodeExpiry(NOW).toISOString()).toBe('2026-12-24T10:15:00.000Z');
    expect(RESET_CODE_MINUTES).toBe(15);
  });
});

describe('resetCodeState', () => {
  it('is live inside the window, unused and unguessed', () => {
    expect(resetCodeState(token(), NOW)).toBe('live');
  });

  it('is expired once the window has passed', () => {
    expect(resetCodeState(token({ expiresAt: new Date('2026-12-24T09:59:59.999Z') }), NOW)).toBe('expired');
  });

  it('is expired at the exact moment it runs out, not a millisecond later', () => {
    expect(resetCodeState(token({ expiresAt: NOW }), NOW)).toBe('expired');
  });

  it('is used once it has been spent', () => {
    expect(resetCodeState(token({ usedAt: NOW }), NOW)).toBe('used');
  });

  it('says used rather than expired for a code that was spent and then went stale', () => {
    // Somebody who has already reset their password is told *that*, not that their code is old:
    // the second sends them back to the form to ask for another one they do not need.
    const spentAndStale = token({
      usedAt: new Date('2026-12-24T09:50:00.000Z'),
      expiresAt: new Date('2026-12-24T09:55:00.000Z'),
    });

    expect(resetCodeState(spentAndStale, NOW)).toBe('used');
  });

  it('is burnt after five wrong answers', () => {
    expect(resetCodeState(token({ attempts: RESET_CODE_MAX_ATTEMPTS }), NOW)).toBe('burnt');
    expect(resetCodeState(token({ attempts: RESET_CODE_MAX_ATTEMPTS - 1 }), NOW)).toBe('live');
  });

  it('says expired rather than burnt for a code that ran out of both', () => {
    const over = token({ expiresAt: new Date('2026-12-24T09:00:00.000Z'), attempts: 9 });

    expect(resetCodeState(over, NOW)).toBe('expired');
  });
});

describe('resetWindowStart', () => {
  it('looks back exactly as far as a code lives', () => {
    // The cap on how many codes an address may be sent and the life of one code are the same
    // window on purpose: a customer whose newest code is still live has had one sent recently.
    expect(resetWindowStart(NOW).toISOString()).toBe('2026-12-24T09:45:00.000Z');
    expect(RESET_CODES_PER_WINDOW).toBe(3);
  });
});

describe('resetLookupStart', () => {
  it('looks back further than a code lives, which is the whole reason it exists', () => {
    // **The defect this constant was added for.** A code is found by when it was made and stops
    // working fifteen minutes later, so a search window of fifteen minutes drops the token at the
    // instant it expires — and `expired`, the one answer criterion 4 asks for, can never be given.
    expect(RESET_CODE_LOOKUP_MINUTES).toBeGreaterThan(RESET_CODE_MINUTES);
    expect(resetLookupStart(NOW).toISOString()).toBe('2026-12-24T09:00:00.000Z');
  });

  it('still holds a code that has only just run out', () => {
    // A code made at the oldest live moment — `RESET_CODE_MINUTES` ago — expires now. It has to
    // still be inside the search, or somebody typing it is told nothing they can act on.
    const madeWhenItWouldExpireNow = new Date(NOW.getTime() - RESET_CODE_MINUTES * 60_000);

    expect(madeWhenItWouldExpireNow.getTime()).toBeGreaterThan(resetLookupStart(NOW).getTime());
  });
});

describe('the channel this arrives on', () => {
  it('is one the database knows, and email is among them', () => {
    // The same guard `booking.spec.ts` puts on the status list: a domain file that names a
    // database enum's member must fail when that member is renamed, not at run time.
    expect(Object.values(LoginTokenChannel)).toContain('email_code');
  });
});
