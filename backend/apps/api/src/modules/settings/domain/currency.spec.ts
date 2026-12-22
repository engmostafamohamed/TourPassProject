import { describe, expect, it } from 'vitest';

import { US_DOLLAR, convertMinor, currenciesFrom, toUsdMinor, type Currency } from './currency.js';

/**
 * The arithmetic is checked against `design/tour-money.js`'s own numbers, which are the rates the
 * prototype ships with: EGP at 48.6 to the dollar rounded to the nearest ten pounds, EUR at 0.92
 * rounded to the nearest euro.
 */

const EGYPTIAN_POUND: Currency = {
  code: 'EGP',
  rate: 48.6,
  roundTo: 10,
  name: { en: 'Egyptian pound', ar: 'جنيه مصري' },
};

const EURO: Currency = {
  code: 'EUR',
  rate: 0.92,
  roundTo: 1,
  name: { en: 'Euro', ar: 'يورو' },
};

describe('convertMinor', () => {
  it('leaves a dollar price alone, because every price is already in dollars', () => {
    expect(convertMinor(19_000, US_DOLLAR)).toBe(19_000);
    expect(convertMinor(189_500, US_DOLLAR)).toBe(189_500);
  });

  it('converts to pounds and rounds to the nearest ten, as the prototype quotes them', () => {
    // $190 × 48.6 = EGP 9,234, quoted as EGP 9,230.
    expect(convertMinor(19_000, EGYPTIAN_POUND)).toBe(923_000);
    // $1,895 × 48.6 = EGP 92,097, quoted as EGP 92,100.
    expect(convertMinor(189_500, EGYPTIAN_POUND)).toBe(9_210_000);
  });

  it('converts to euros and rounds to the nearest euro', () => {
    // $190 × 0.92 = €174.80, quoted as €175.
    expect(convertMinor(19_000, EURO)).toBe(17_500);
  });

  it('rounds a half up, never to even', () => {
    // $1.50 at parity is $2, not $2 by luck: the prototype uses Math.round and the golden file
    // records what that produced.
    expect(convertMinor(150, US_DOLLAR)).toBe(200);
    expect(convertMinor(149, US_DOLLAR)).toBe(100);
  });

  it('leaves nothing owed at nothing', () => {
    expect(convertMinor(0, EGYPTIAN_POUND)).toBe(0);
  });
});

describe('toUsdMinor', () => {
  it('takes a figure a visitor typed back to dollars, so it lands on the same filter', () => {
    // Somebody reading prices in pounds and asking for "up to 10,000" means EGP 10,000, which is
    // about $206 — not $10,000, which is every trip there is.
    expect(toUsdMinor(1_000_000, EGYPTIAN_POUND)).toBe(20_576);
    expect(toUsdMinor(19_000, US_DOLLAR)).toBe(19_000);
  });

  it('is the other half of convertMinor, to within the rounding the currency asked for', () => {
    const quoted = convertMinor(19_000, EGYPTIAN_POUND);

    // Not exactly 19_000: EGP is quoted to the nearest ten pounds, so the trip back cannot
    // recover what the rounding dropped. Within a dollar is what a filter needs.
    expect(Math.abs(toUsdMinor(quoted, EGYPTIAN_POUND) - 19_000)).toBeLessThan(100);
  });
});

describe('currenciesFrom', () => {
  it('offers the dollar alone when nothing is configured, which is the launch state (D26)', () => {
    expect(currenciesFrom(undefined)).toEqual([US_DOLLAR]);
    expect(currenciesFrom([])).toEqual([US_DOLLAR]);
  });

  it('keeps the dollar first even when the row leaves it out', () => {
    // Every price in the database is authored in dollars, so a settings row without it would
    // describe a site with no prices at all.
    expect(currenciesFrom([EGYPTIAN_POUND]).map((currency) => currency.code)).toEqual(['USD', 'EGP']);
  });

  it('adds a currency the way the acceptance criterion asks: one row, no deploy', () => {
    const enabled = currenciesFrom([EGYPTIAN_POUND, EURO]);

    expect(enabled).toHaveLength(3);
    expect(enabled[1]).toEqual(EGYPTIAN_POUND);
  });

  it('never lists the dollar twice, whatever the row says about it', () => {
    const enabled = currenciesFrom([{ ...US_DOLLAR, rate: 2 }, EURO]);

    expect(enabled.filter((currency) => currency.code === 'USD')).toEqual([US_DOLLAR]);
  });

  it('keeps the first mention of a code and not the last', () => {
    const enabled = currenciesFrom([EGYPTIAN_POUND, { ...EGYPTIAN_POUND, rate: 99 }]);

    expect(enabled).toHaveLength(2);
    expect(enabled[1]?.rate).toBe(48.6);
  });

  it.each([
    ['a rate of nought', { ...EURO, rate: 0 }],
    ['a negative rate', { ...EURO, rate: -1 }],
    ['a rate that is not a number', { ...EURO, rate: 'cheap' }],
    ['a lower-case code', { ...EURO, code: 'eur' }],
    ['a rounding step nobody offers', { ...EURO, roundTo: 3 }],
    ['no name in Arabic', { ...EURO, name: { en: 'Euro' } }],
  ])('drops a row with %s rather than pricing the site at NaN', (_what, broken) => {
    expect(currenciesFrom([broken])).toEqual([US_DOLLAR]);
  });

  it('drops the whole row rather than half of it', () => {
    // zod parses the array as a whole, so one bad entry takes the good one with it. That is the
    // safe direction: a list half of whose rates were rejected is a price list nobody chose.
    expect(currenciesFrom([EURO, { ...EGYPTIAN_POUND, rate: 0 }])).toEqual([US_DOLLAR]);
  });
});
