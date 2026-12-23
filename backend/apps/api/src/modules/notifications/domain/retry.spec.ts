import { describe, expect, it } from 'vitest';

import { afterFailure, MAX_ATTEMPTS, RETRY_DELAYS_SECONDS } from './retry.js';

const NOW = new Date('2026-12-23T10:00:00.000Z');

/** How many seconds `afterFailure` put between `NOW` and the next attempt. */
function waitAfter(attempts: number): number {
  const decision = afterFailure(attempts, NOW);
  if (decision.giveUp) throw new Error('expected another attempt');

  return (decision.nextTryAt.getTime() - NOW.getTime()) / 1000;
}

describe('afterFailure', () => {
  it('waits a minute after the first failure', () => {
    expect(waitAfter(1)).toBe(60);
  });

  it('waits longer each time', () => {
    expect([waitAfter(1), waitAfter(2), waitAfter(3)]).toEqual([...RETRY_DELAYS_SECONDS]);
  });

  it('gives up once every attempt is used', () => {
    expect(afterFailure(MAX_ATTEMPTS, NOW)).toEqual({ giveUp: true });
  });

  it('stays given up past the last attempt', () => {
    // A row somebody retried by hand, or two workers racing: it must not start over.
    expect(afterFailure(MAX_ATTEMPTS + 5, NOW)).toEqual({ giveUp: true });
  });

  it('has one delay for every retry', () => {
    // The table is read with `attempts - 1`, so the first attempt plus one delay each is the
    // whole of MAX_ATTEMPTS. A fifth delay added without raising the ceiling would never be used.
    expect(RETRY_DELAYS_SECONDS).toHaveLength(MAX_ATTEMPTS - 1);
  });

  it('never moves the next attempt into the past', () => {
    for (let attempts = 1; attempts < MAX_ATTEMPTS; attempts += 1) {
      expect(waitAfter(attempts)).toBeGreaterThan(0);
    }
  });
});
