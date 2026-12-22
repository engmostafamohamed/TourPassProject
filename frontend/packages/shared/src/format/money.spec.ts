import { describe, expect, it } from 'vitest';

import { formatMoney, formatPercent } from './money';

describe('formatMoney', () => {
  it('shows whole dollars, with a thousands separator', () => {
    expect(formatMoney(134_000, 'USD')).toBe('$1,340');
  });

  it('drops the cents rather than showing .00', () => {
    expect(formatMoney(52_000, 'USD')).toBe('$520');
  });

  it('shows nothing owed as zero, not as an empty string', () => {
    expect(formatMoney(0, 'USD')).toBe('$0');
  });

  it('rounds a part-dollar amount to the nearest dollar, which no amount in the product reaches', () => {
    // Found by `TP-455`: every case above is a whole dollar, so `maximumFractionDigits: 0` had
    // never been asked to round anything. $190.50 reads as **$191** — fifty cents more than is
    // charged.
    //
    // It is pinned rather than changed because nothing can produce such an amount today: the
    // pricing engine rounds every step to a whole dollar (`wholeUnits`), and the one path it
    // leaves unrounded on purpose — an add-on multiplied to the cent — starts from a whole-dollar
    // price in all 116 of the seeded add-ons. The day an add-on is priced at $12.50 this becomes
    // a price shown wrong, and the decision is then whether a trip is still quoted in whole
    // dollars at all (D26, D43), not a format string.
    expect(formatMoney(19_050, 'USD')).toBe('$191');
    expect(formatMoney(19_049, 'USD')).toBe('$190');
  });

  it('uses Arabic digits in Arabic', () => {
    const arabic = formatMoney(134_000, 'USD', 'ar');
    expect(arabic).toContain('١');
    expect(arabic).not.toContain('1');
  });

  it('formats a currency that is not yet enabled, so turning one on is a settings change', () => {
    // Matched in parts: Intl separates the code from the number with a non-breaking space, and
    // which space it picks has changed between ICU versions before now.
    const egp = formatMoney(6_512_400, 'EGP');
    expect(egp).toContain('EGP');
    expect(egp).toContain('65,124');
  });
});

describe('formatPercent', () => {
  it('reads a discount as a percentage', () => {
    expect(formatPercent(25)).toBe('25%');
  });

  it('keeps a half percent', () => {
    expect(formatPercent(7.5)).toBe('7.5%');
  });

  it('never shows a negative discount', () => {
    expect(formatPercent(-10)).toBe('0%');
  });
});
