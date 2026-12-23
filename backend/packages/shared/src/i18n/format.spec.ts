import { describe, expect, it } from 'vitest';

import { formatCount, formatDay, formatMoney } from './format.js';

/**
 * These assertions are the agreement with `frontend/packages/shared/src/format/`, which this
 * file deliberately copies and cannot import. They are written as exact strings on purpose: a
 * looser test would pass while the email and the page disagreed.
 */
describe('what an email says a figure is', () => {
  it('TP-103 prints whole dollars, as the website does', () => {
    expect(formatMoney(83_200, 'USD')).toBe('$832');
    expect(formatMoney(104_500, 'USD', 'en')).toBe('$1,045');
  });

  it('TP-103 prints Arabic-Indic digits in Arabic', () => {
    // `Intl.NumberFormat('ar')` would give Latin digits. This is why the locale is `ar-EG`.
    expect(formatMoney(83_200, 'USD', 'ar')).toMatch(/٨٣٢/u);
  });

  it('TP-103 rounds away the cents rather than showing them', () => {
    // The pricing engine lands every step on a whole unit (`D43`), so this is the agreed
    // simplification and not a loss. `TP-455` pinned the same thing on the website.
    expect(formatMoney(19_050, 'USD')).toBe('$191');
  });

  it('TP-103 reads a date column as a calendar day, never a moment', () => {
    // `new Date('2026-11-18')` is midnight UTC; west of Greenwich that is the 17th (`D12`).
    expect(formatDay('2026-11-18')).toBe('18 November 2026');
    expect(formatDay('2026-11-18', 'ar')).toBe('١٨ نوفمبر ٢٠٢٦');
  });

  it('TP-103 hands back anything it cannot read, rather than printing Invalid Date', () => {
    expect(formatDay('')).toBe('');
    expect(formatDay('not-a-day')).toBe('not-a-day');
  });
});

describe('formatCount', () => {
  it('writes a count in Latin digits for English', () => {
    expect(formatCount(4, 'en')).toBe('4');
    expect(formatCount(1200, 'en')).toBe('1,200');
  });

  it('writes a count in Arabic-Indic digits for Arabic', () => {
    // The fault this exists for: a date formatted through Intl beside a count formatted with
    // `String()`, in one Arabic sentence.
    expect(formatCount(4, 'ar')).toMatch(/٤/u);
    expect(formatCount(4, 'ar')).not.toBe('4');
  });
});
