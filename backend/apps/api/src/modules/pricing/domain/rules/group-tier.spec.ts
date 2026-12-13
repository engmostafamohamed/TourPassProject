import { describe, expect, it } from 'vitest';

import { tierFor, type GroupTier } from './group-tier.js';

const FOUR: GroupTier = { minPax: 4, pct: 5 };
const EIGHT: GroupTier = { minPax: 8, pct: 10 };
const TIERS = [FOUR, EIGHT];

describe('tierFor', () => {
  it('gives nothing below the first tier', () => {
    expect(tierFor(TIERS, 3)).toBeNull();
  });

  it('fires exactly at the head count', () => {
    expect(tierFor(TIERS, 4)).toBe(FOUR);
    expect(tierFor(TIERS, 8)).toBe(EIGHT);
  });

  it('holds the lower tier between the two', () => {
    expect(tierFor(TIERS, 6)).toBe(FOUR);
  });

  it('does not stack: the largest tier reached is the only one that fires', () => {
    expect(tierFor(TIERS, 12)).toBe(EIGHT);
  });

  it('has nothing to give when no tier is configured', () => {
    expect(tierFor([], 20)).toBeNull();
  });
});
