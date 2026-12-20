import { describe, expect, it } from 'vitest';

import { SIGN_IN_LIMITS, lockStateFrom } from './sign-in-window.js';

/** `TP-93`. The arithmetic behind `D19`'s "five failed attempts in fifteen minutes, locked fifteen". */

const NOW = new Date('2026-12-19T12:00:00.000Z');

/** `minutes` ago. */
const ago = (minutes: number): Date => new Date(NOW.getTime() - minutes * 60_000);

describe('TP-93: the sign-in failure window', () => {
  it('carries D19’s numbers', () => {
    expect(SIGN_IN_LIMITS).toEqual({ maxFailures: 5, windowMinutes: 15 });
  });

  it('lets a clean address through', () => {
    expect(lockStateFrom([], NOW)).toEqual({ locked: false, retryAfterSeconds: 0 });
  });

  it('lets the fifth attempt through and refuses the sixth', () => {
    const four = [ago(4), ago(3), ago(2), ago(1)];

    expect(lockStateFrom(four, NOW).locked).toBe(false);
    expect(lockStateFrom([...four, ago(0.5)], NOW).locked).toBe(true);
  });

  it('ignores failures that have left the window', () => {
    // Five failures, but every one of them more than fifteen minutes ago.
    const old = [ago(60), ago(40), ago(30), ago(20), ago(16)];

    expect(lockStateFrom(old, NOW).locked).toBe(false);
  });

  it('counts only the ones inside it when some are older', () => {
    const mixed = [ago(90), ago(20), ago(10), ago(9), ago(8), ago(7)];

    // Four inside the window: 10, 9, 8 and 7 minutes ago.
    expect(lockStateFrom(mixed, NOW).locked).toBe(false);
  });

  describe('Retry-After', () => {
    it('counts from the oldest failure still in the window, not the newest', () => {
      // The first of the five was 10 minutes ago, so 5 minutes of its 15 remain. Counting from
      // the newest would hold them a full quarter of an hour after their *first* mistake.
      const five = [ago(10), ago(9), ago(8), ago(7), ago(6)];

      expect(lockStateFrom(five, NOW)).toEqual({ locked: true, retryAfterSeconds: 5 * 60 });
    });

    it('is never zero, however close the release is', () => {
      const five = [ago(14.999), ago(14), ago(13), ago(12), ago(11)];
      const state = lockStateFrom(five, NOW);

      expect(state.locked).toBe(true);
      expect(state.retryAfterSeconds).toBeGreaterThanOrEqual(1);
    });

    it('does not move when more attempts arrive, which is what makes the window fixed', () => {
      const five = [ago(10), ago(9), ago(8), ago(7), ago(6)];
      const andMore = [...five, ago(2), ago(1), ago(0.5)];

      // D19 chose a fixed window over a growing one. Refused attempts are not recorded at all —
      // the caller guards before it writes — but even if they were, they must not extend it.
      expect(lockStateFrom(andMore, NOW).retryAfterSeconds).toBe(lockStateFrom(five, NOW).retryAfterSeconds);
    });
  });

  it('reads the times in whatever order the database returned them', () => {
    const shuffled = [ago(6), ago(10), ago(8), ago(9), ago(7)];

    expect(lockStateFrom(shuffled, NOW)).toEqual({ locked: true, retryAfterSeconds: 5 * 60 });
  });

  it('takes other limits, so a different feature can use its own', () => {
    // TP-93's own scope note: OTP, booking and contact set their thresholds with the features
    // that own them (D19), and this is the dial they turn.
    const two = [ago(1), ago(0.5)];

    expect(lockStateFrom(two, NOW, { maxFailures: 2, windowMinutes: 5 }).locked).toBe(true);
    expect(lockStateFrom(two, NOW, { maxFailures: 3, windowMinutes: 5 }).locked).toBe(false);
  });
});
