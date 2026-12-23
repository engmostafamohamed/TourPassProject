import { describe, expect, it } from 'vitest';

import { voucherDiscountMinor, type VoucherOffer } from './voucher-discount.js';

const percent = (value: number): VoucherOffer => ({ code: 'TP-WELCOME10', kind: 'percent', value });
const fixed = (value: number): VoucherOffer => ({ code: 'TP-FRIEND75', kind: 'fixed', value });

describe('TP-46 what a voucher takes off', () => {
  it('takes a percentage of the trip', () => {
    // TP-WELCOME10 on a $190 trip.
    expect(voucherDiscountMinor(percent(10), 19_000)).toBe(1_900);
  });

  it('takes a fixed amount as it stands', () => {
    // TP-FRIEND75 on a $1,380 trip.
    expect(voucherDiscountMinor(fixed(7_500), 138_000)).toBe(7_500);
  });

  it('rounds a percentage to a whole dollar, as every other price is rounded', () => {
    // 10% of $190.50 is $19.05, and TourPass prices trips in whole dollars (`money.ts`).
    expect(voucherDiscountMinor(percent(10), 19_050)).toBe(1_900);
  });

  describe('never more than the trip', () => {
    it('caps a fixed amount larger than the trip', () => {
      // TP-NILE250 is $250 and a day trip is $95: the trip becomes free, never a credit.
      expect(voucherDiscountMinor(fixed(25_000), 9_500)).toBe(9_500);
    });

    it('caps a percentage over a hundred', () => {
      expect(voucherDiscountMinor(percent(150), 19_000)).toBe(19_000);
    });
  });

  describe('never negative', () => {
    it('answers nothing for a negative value', () => {
      expect(voucherDiscountMinor(fixed(-5_000), 19_000)).toBe(0);
    });

    it('answers nothing on a trip of nothing', () => {
      expect(voucherDiscountMinor(percent(10), 0)).toBe(0);
      expect(voucherDiscountMinor(fixed(7_500), 0)).toBe(0);
    });
  });
});
