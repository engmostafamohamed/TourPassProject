import { describe, expect, it } from 'vitest';

import {
  CHALLENGE_MAX_ATTEMPTS,
  CHALLENGE_MINUTES,
  challengeExpiry,
  challengeProblem,
  hashChallengeToken,
  newChallengeToken,
} from './challenge.js';

const now = new Date('2026-12-29T10:00:00.000Z');
const good = { expiresAt: challengeExpiry(now), usedAt: null, attempts: 0 };

describe('newChallengeToken', () => {
  it('is long enough that there is nothing to search', () => {
    // 32 bytes as base64url. The reset code is six digits and is hashed with argon2 for exactly
    // the opposite reason (TP-425).
    expect(newChallengeToken()).toMatch(/^[\w-]{43}$/u);
  });

  it('is different every time', () => {
    expect(newChallengeToken()).not.toBe(newChallengeToken());
  });
});

describe('hashChallengeToken', () => {
  it('is the same for one token and different for another', () => {
    const token = newChallengeToken();

    expect(hashChallengeToken(token)).toBe(hashChallengeToken(token));
    expect(hashChallengeToken(token)).not.toBe(hashChallengeToken(newChallengeToken()));
  });

  it('does not contain the token it was made from', () => {
    const token = newChallengeToken();

    expect(hashChallengeToken(token)).not.toContain(token);
  });
});

describe('challengeExpiry', () => {
  it('is five minutes out', () => {
    expect(challengeExpiry(now).getTime() - now.getTime()).toBe(CHALLENGE_MINUTES * 60 * 1000);
  });
});

describe('challengeProblem', () => {
  it('is null for a fresh, unused challenge', () => {
    expect(challengeProblem(good, now)).toBeNull();
  });

  it('reports one that has run out of time', () => {
    expect(challengeProblem({ ...good, expiresAt: now }, now)).toBe('expired');
  });

  it('reports one that has already been spent', () => {
    expect(challengeProblem({ ...good, usedAt: now }, now)).toBe('used');
  });

  it('reports one that has had its five wrong codes', () => {
    expect(challengeProblem({ ...good, attempts: CHALLENGE_MAX_ATTEMPTS }, now)).toBe('too_many_attempts');
  });

  it('still allows the last of the five', () => {
    expect(challengeProblem({ ...good, attempts: CHALLENGE_MAX_ATTEMPTS - 1 }, now)).toBeNull();
  });

  it('reports expiry first, because that is the one the person can act on', () => {
    expect(challengeProblem({ expiresAt: now, usedAt: now, attempts: CHALLENGE_MAX_ATTEMPTS }, now)).toBe(
      'expired',
    );
  });
});
