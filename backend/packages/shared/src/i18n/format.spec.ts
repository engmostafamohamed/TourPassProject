import { describe, expect, it } from 'vitest';

import { formatCount, formatDay, formatCairoMoment, formatMoney } from './format.js';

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

describe('formatCairoMoment', () => {
  // 21:00 UTC is 23:00 in Cairo, which is the case that makes this function necessary: a
  // waitlist offer made then lapses at 23:00 the following evening, and an email printing only
  // the day would let its reader believe they had until midnight (`TP-78`).
  const lateEvening = new Date('2026-12-28T21:00:00.000Z');

  it('writes the day and the hour in Cairo, not in UTC', () => {
    expect(formatCairoMoment(lateEvening, 'en')).toBe('28 December 2026 at 23:00');
  });

  it('writes it in Arabic digits for an Arabic reader', () => {
    const written = formatCairoMoment(lateEvening, 'ar');

    expect(written).toContain('ديسمبر');
    expect(written).not.toMatch(/\d/u);
    // Eleven in the evening, which is the same instant as the English `23:00` above. **The clock
    // is the locale's and not ours**: `ar-EG` reads 12-hour with ص/م and `en-GB` reads 24-hour,
    // and each is what its own reader expects. Asserted because a first draft of this function
    // forced `hourCycle: 'h23'` on both — which would have printed an Egyptian customer a
    // deadline in a format nobody there writes, and disagreed with the website, whose
    // `formatCairoMoment` has left the clock to the locale since it was written for a held
    // booking.
    expect(written).toMatch(/١١:٠٠\s*م/u);
  });

  it('agrees with the English about the instant, whichever clock it prints it on', () => {
    const morning = new Date('2026-12-28T06:30:00.000Z');

    expect(formatCairoMoment(morning, 'en')).toBe('28 December 2026 at 08:30');
    // Half past eight in the morning, in the other language's own digits and clock.
    expect(formatCairoMoment(morning, 'ar')).toMatch(/٨:٣٠\s*ص/u);
  });

  it('reads the day in Cairo, which can be the next one', () => {
    // 22:30 UTC on the 27th is already 00:30 on the 28th in Cairo. A formatter left in UTC would
    // print the 27th — the same fault `TP-36` found in `balanceDueOn` and `TP-51` found in a
    // voucher test (`D12`).
    expect(formatCairoMoment(new Date('2026-12-27T22:30:00.000Z'), 'en')).toBe('28 December 2026 at 00:30');
  });
});
