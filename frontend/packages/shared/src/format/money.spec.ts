import { describe, expect, it } from 'vitest';

import {
  formatCairoDay,
  formatDay,
  formatList,
  formatMoney,
  formatNumber,
  formatPercent,
  formatRating,
} from './money';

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

describe('formatNumber', () => {
  it('groups thousands the way the reader expects', () => {
    expect(formatNumber(1900)).toBe('1,900');
  });

  it('uses Arabic digits in Arabic, which plain `ar` would not', () => {
    // `Intl.NumberFormat('ar')` answers `1,900`; only `ar-EG` answers in Arabic digits. This is
    // the assertion that keeps `LANGUAGE_LOCALE` in the path.
    expect(formatNumber(1900, 'ar')).toBe('١٬٩٠٠');
  });

  it('shows a single figure without a separator', () => {
    expect(formatNumber(3, 'ar')).toBe('٣');
  });
});

describe('formatDay', () => {
  it("reads a trip date as a calendar day, in the site's own day-first order", () => {
    expect(formatDay('2026-12-22')).toBe('22 Dec 2026');
  });

  it('names the month in Arabic, with Arabic digits', () => {
    expect(formatDay('2026-12-22', 'ar')).toBe('٢٢ ديسمبر ٢٠٢٦');
  });

  /**
   * The comma is `en-GB`'s, and it is what the site has always rendered. Three of the five
   * formatters this replaced carried a comment promising `Sat 19 Dec 2026`, with no comma, from
   * the same options — so the comments were wrong and nobody had looked. Asserted as it is.
   */
  it('gives the weekday when a visitor is choosing between dates', () => {
    expect(formatDay('2026-12-19', 'en', 'weekday')).toBe('Sat, 19 Dec 2026');
  });

  it('spells the whole thing out where there is room', () => {
    expect(formatDay('2027-03-06', 'en', 'long')).toBe('Saturday, 6 March 2027');
  });

  /**
   * The defect this exists to prevent. `new Date('2026-01-01')` is midnight **UTC**, which is
   * 31 December anywhere west of Greenwich — so a trip date would print the day before for a
   * visitor in New York, always. Trip dates are `date` columns with no time (`D12`), so the day
   * is read in UTC and printed in UTC.
   */
  it('prints the day it was given, whatever the machine thinks the time is', () => {
    expect(formatDay('2026-01-01')).toBe('1 Jan 2026');
    expect(formatDay('2026-12-31')).toBe('31 Dec 2026');
  });

  it('hands back anything that is not a date rather than printing Invalid Date', () => {
    expect(formatDay('')).toBe('');
    expect(formatDay('soon')).toBe('soon');
  });
});

describe('formatRating', () => {
  it('keeps the decimal a whole score would otherwise lose', () => {
    expect(formatRating(5)).toBe('5.0');
    expect(formatRating(4.9)).toBe('4.9');
  });

  it('reads in Arabic digits, with the Arabic decimal mark', () => {
    expect(formatRating(4.9, 'ar')).toBe('٤٫٩');
  });
});

describe('formatList', () => {
  it("joins with the language's own conjunction", () => {
    expect(formatList(['English', 'Arabic', 'French'])).toBe('English, Arabic and French');
  });

  /** Arabic joins with `و` and no comma, which `join(', ')` can never produce. */
  it('joins Arabic the way Arabic joins', () => {
    expect(formatList(['الإنجليزية', 'العربية'], 'ar')).toBe('الإنجليزية والعربية');
  });

  it('gives one item back on its own', () => {
    expect(formatList(['English'])).toBe('English');
    expect(formatList([])).toBe('');
  });
});

describe('formatCairoDay', () => {
  it('names the Cairo day an instant falls on', () => {
    expect(formatCairoDay('2027-02-14T09:30:00.000Z')).toBe('14 February 2027');
  });

  /**
   * Cairo is ahead of UTC, so late in the UTC evening it is already the next day there. A
   * review written at 23:30 UTC on the 13th was written on the 14th as far as anyone in the
   * office is concerned, and that is the day to print.
   */
  it('reads the instant in Cairo and not in UTC', () => {
    expect(formatCairoDay('2027-02-13T23:30:00.000Z')).toBe('14 February 2027');
  });

  it('reads in Arabic too', () => {
    expect(formatCairoDay('2027-02-14T09:30:00.000Z', 'ar')).toBe('١٤ فبراير ٢٠٢٧');
  });

  it('hands back anything that is not an instant rather than printing Invalid Date', () => {
    expect(formatCairoDay('never')).toBe('never');
  });
});
