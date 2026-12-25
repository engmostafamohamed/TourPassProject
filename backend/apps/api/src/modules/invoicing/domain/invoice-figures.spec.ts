import { describe, expect, it } from 'vitest';

import { invoiceFiguresFor, type InvoiceableBooking } from './invoice-figures.js';

const TRIP = { en: 'Luxor and Aswan', ar: 'الأقصر وأسوان' };
const BALLOON = { en: 'Hot-air balloon', ar: 'منطاد' };
const GUIDE = { en: 'Private guide', ar: 'مرشد خاص' };

function booking(over: Partial<InvoiceableBooking> = {}): InvoiceableBooking {
  return {
    totalMinor: 138_000,
    programmeTitle: TRIP,
    addons: [{ name: BALLOON, qty: 2, unitPriceMinor: 12_000, totalMinor: 24_000 }],
    ...over,
  };
}

describe('invoiceFiguresFor', () => {
  it('bills the trip and each extra on its own line', () => {
    const figures = invoiceFiguresFor(booking());

    expect(figures.lines).toEqual([
      { description: TRIP, qty: 1, unitMinor: 114_000, totalMinor: 114_000 },
      { description: BALLOON, qty: 2, unitMinor: 12_000, totalMinor: 24_000 },
    ]);
  });

  it('adds up to what the booking was charged, extras or none', () => {
    // The one property an invoice must have. Asserted over both shapes because the trip line is
    // computed as the remainder, which is where an off-by-one would live.
    for (const input of [booking(), booking({ addons: [] })]) {
      const figures = invoiceFiguresFor(input);
      const sum = figures.lines.reduce((total, line) => total + line.totalMinor, 0);

      expect(sum).toBe(input.totalMinor);
      expect(figures.totalMinor).toBe(input.totalMinor);
    }
  });

  it('takes the discount off the trip and never off the extras', () => {
    // A voucher came off the trip price (`TP-46`), so the trip line is the one that shrinks and
    // the balloon is still billed at its catalogue price.
    const figures = invoiceFiguresFor(booking({ totalMinor: 124_200 }));

    expect(figures.lines[0]).toEqual({ description: TRIP, qty: 1, unitMinor: 100_200, totalMinor: 100_200 });
    expect(figures.lines[1]?.totalMinor).toBe(24_000);
  });

  it('keeps every extra, including two of them', () => {
    const figures = invoiceFiguresFor(
      booking({
        totalMinor: 165_500,
        addons: [
          { name: BALLOON, qty: 2, unitPriceMinor: 12_000, totalMinor: 24_000 },
          { name: GUIDE, qty: 1, unitPriceMinor: 27_500, totalMinor: 27_500 },
        ],
      }),
    );

    expect(figures.lines).toHaveLength(3);
    expect(figures.lines[0]?.totalMinor).toBe(114_000);
  });

  it('charges no VAT, because nobody has decided any', () => {
    // `D11` is open. The day it closes, this test is what has to change — deliberately, and with
    // a decision behind it.
    expect(invoiceFiguresFor(booking()).vatMinor).toBe(0);
    expect(invoiceFiguresFor(booking()).subtotalMinor).toBe(138_000);
  });
});
