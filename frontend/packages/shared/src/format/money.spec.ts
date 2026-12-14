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
