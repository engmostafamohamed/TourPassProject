import { describe, expect, it } from 'vitest';

import { childPriceOf, payingChildren, type ChildRule } from './child.js';

const RULE: ChildRule = { ageFrom: 2, ageTo: 11, pct: 70 };

describe('payingChildren', () => {
  it('charges the children when the programme has a child rule', () => {
    expect(payingChildren(3, RULE)).toBe(3);
  });

  it('charges none of them when it has not — and seats none either', () => {
    expect(payingChildren(3, null)).toBe(0);
  });

  it('never goes negative', () => {
    expect(payingChildren(-2, RULE)).toBe(0);
  });
});

describe('childPriceOf', () => {
  it('takes the configured share of the adult price', () => {
    expect(childPriceOf(69_000, RULE)).toBe(48_300);
  });

  it('rounds to the dollar, per traveller, not on the group', () => {
    // 65% of $690 is $448.50 → $449 each, so two children are $898 and not $897.
    expect(childPriceOf(69_000, { ...RULE, pct: 65 })).toBe(44_900);
  });

  it('reports 70% even with no rule, because the quote still shows a child price', () => {
    expect(childPriceOf(134_000, null)).toBe(93_800);
  });

  it('charges the adult price at 100 and nothing at 0', () => {
    expect(childPriceOf(52_000, { ...RULE, pct: 100 })).toBe(52_000);
    expect(childPriceOf(52_000, { ...RULE, pct: 0 })).toBe(0);
  });
});
