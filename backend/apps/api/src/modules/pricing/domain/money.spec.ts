import { describe, expect, it } from 'vitest';

import { pctOf, wholeUnits } from './money.js';

describe('wholeUnits', () => {
  it('leaves a whole amount alone', () => {
    expect(wholeUnits(134_000)).toBe(134_000);
  });

  it('rounds to the dollar, not to the cent', () => {
    // 1340 × 1.25 × 0.95 = 1591.25, which the prototype charges as 1591.
    expect(wholeUnits(159_125)).toBe(159_100);
  });

  it('rounds a half up', () => {
    expect(wholeUnits(150)).toBe(200);
    expect(wholeUnits(149)).toBe(100);
  });

  it('rounds zero to zero', () => {
    expect(wholeUnits(0)).toBe(0);
    expect(wholeUnits(49)).toBe(0);
  });
});

describe('pctOf', () => {
  it('takes a share and rounds it to the dollar', () => {
    expect(pctOf(134_000, 70)).toBe(93_800);
  });

  it('is the whole amount at 100 and nothing at 0', () => {
    expect(pctOf(52_000, 100)).toBe(52_000);
    expect(pctOf(52_000, 0)).toBe(0);
  });

  it('rounds an odd share the way the deposit does', () => {
    // 20% of $1591 is $318.20 — the deposit asked for is $318.
    expect(pctOf(159_100, 20)).toBe(31_800);
  });
});
