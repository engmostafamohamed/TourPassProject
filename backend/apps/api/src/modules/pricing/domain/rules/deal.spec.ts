import { describe, expect, it } from 'vitest';

import { discounted } from './deal.js';

describe('discounted', () => {
  it('changes nothing at 0%', () => {
    expect(discounted(134_000, 0)).toBe(134_000);
  });

  it('takes the percentage off', () => {
    expect(discounted(134_000, 15)).toBe(113_900);
  });

  it('rounds to the dollar', () => {
    // 22% off $1340 is $1045.20, charged as $1045.
    expect(discounted(134_000, 22)).toBe(104_500);
  });

  it('discounts an unrounded price, because the prototype discounts the base and not the rounded price', () => {
    // $1591.25 at 15% off is $1352.56 → $1353. Rounding first would have answered $1352.
    expect(discounted(159_125, 15)).toBe(135_300);
  });

  it('leaves nothing at 100%', () => {
    expect(discounted(134_000, 100)).toBe(0);
  });
});
