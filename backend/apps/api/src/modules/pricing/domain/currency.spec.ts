import { describe, expect, it } from 'vitest';

import { convert, ENABLED_CURRENCIES, isEnabled } from './currency.js';

describe('the enabled currencies', () => {
  it('is USD alone at launch (D26)', () => {
    expect([...ENABLED_CURRENCIES]).toEqual(['USD']);
  });

  it('accepts USD and nothing else yet', () => {
    expect(isEnabled('USD')).toBe(true);
    expect(isEnabled('EGP')).toBe(false);
    expect(isEnabled('EUR')).toBe(false);
  });

  it('is case sensitive, because a currency code is upper case', () => {
    expect(isEnabled('usd')).toBe(false);
  });
});

describe('convert', () => {
  it('leaves an amount alone at a rate of 1', () => {
    expect(convert(134_000, 1)).toBe(134_000);
  });

  it('converts at the rate given and rounds to the whole unit', () => {
    // $1340 at 48.6 EGP to the dollar is EGP 65,124.
    expect(convert(134_000, 48.6)).toBe(6_512_400);
  });

  it('rounds a fractional result the way a price is rounded', () => {
    expect(convert(10_050, 1.5)).toBe(15_100);
  });
});
