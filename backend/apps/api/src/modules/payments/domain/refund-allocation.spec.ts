import { describe, expect, it } from 'vitest';

import { allocateRefund, plannedRefundMinor, type RefundablePayment } from './refund-allocation.js';

/**
 * Dividing a refund across the payments that made up a booking (`TP-52`, `D59`).
 *
 * Every case here is a real shape of booking: a deposit alone, a deposit and a balance, a payment
 * already partly refunded, and a payment taken in cash. The figures are the seed's own — a $1,380
 * trip at a 20% deposit is $276 and $1,104.
 */

const payment = (over: Partial<RefundablePayment> = {}): RefundablePayment => ({
  id: 'pay-deposit',
  providerRef: '192036465',
  amountMinor: 27_600,
  refundedMinor: 0,
  createdAt: new Date('2026-12-20T10:00:00.000Z'),
  ...over,
});

const balance = payment({
  id: 'pay-balance',
  providerRef: '192036988',
  amountMinor: 110_400,
  createdAt: new Date('2026-12-24T10:00:00.000Z'),
});

describe('dividing a refund across the payments it comes out of', () => {
  it('TP-52 takes it all out of one payment when one is enough', () => {
    const plan = allocateRefund([payment()], 20_000);

    expect(plan.slices).toEqual([
      { paymentId: 'pay-deposit', providerRef: '192036465', amountMinor: 20_000 },
    ]);
    expect(plan.unallocatedMinor).toBe(0);
  });

  it('TP-52 takes the newest payment first, whatever order it is given them in', () => {
    const plan = allocateRefund([payment(), balance], 110_400);

    // The balance, taken four days later, covers it on its own — so the deposit is not touched.
    expect(plan.slices).toEqual([
      { paymentId: 'pay-balance', providerRef: '192036988', amountMinor: 110_400 },
    ]);
  });

  it('TP-52 reaches back to the older payment only for what the newest cannot cover', () => {
    const plan = allocateRefund([payment(), balance], 138_000);

    expect(plan.slices).toEqual([
      { paymentId: 'pay-balance', providerRef: '192036988', amountMinor: 110_400 },
      { paymentId: 'pay-deposit', providerRef: '192036465', amountMinor: 27_600 },
    ]);
    expect(plan.unallocatedMinor).toBe(0);
  });

  it('TP-52 sorts by when the money arrived, not by the order the rows came in', () => {
    const given = allocateRefund([balance, payment()], 138_000);
    const reversed = allocateRefund([payment(), balance], 138_000);

    expect(given).toEqual(reversed);
  });

  it('TP-52 leaves out what has already gone back against a payment', () => {
    const plan = allocateRefund([payment({ refundedMinor: 20_000 })], 27_600);

    // $276 was paid and $200 is already back, so only $76 can come out of it.
    expect(plan.slices).toEqual([{ paymentId: 'pay-deposit', providerRef: '192036465', amountMinor: 7_600 }]);
    expect(plan.unallocatedMinor).toBe(20_000);
  });

  it('TP-52 skips a payment that has nothing left to give', () => {
    const plan = allocateRefund([payment({ refundedMinor: 27_600 }), balance], 50_000);

    expect(plan.slices).toEqual([
      { paymentId: 'pay-balance', providerRef: '192036988', amountMinor: 50_000 },
    ]);
  });

  it('TP-52 reports what it could not place rather than rounding it away', () => {
    const plan = allocateRefund([payment()], 138_000);

    expect(plannedRefundMinor(plan)).toBe(27_600);
    expect(plan.unallocatedMinor).toBe(110_400);
  });

  it('TP-52 cannot send a payment back that never went through a provider', () => {
    // Cash or a bank transfer recorded by hand: there is no transaction to refund.
    const plan = allocateRefund([payment({ providerRef: null })], 27_600);

    expect(plan.slices).toEqual([]);
    expect(plan.unallocatedMinor).toBe(27_600);
  });

  it('TP-52 treats an empty provider reference the same as none at all', () => {
    const plan = allocateRefund([payment({ providerRef: '' })], 27_600);

    expect(plan.slices).toEqual([]);
    expect(plan.unallocatedMinor).toBe(27_600);
  });

  it('TP-52 still sends what it can when one payment of two cannot be refunded', () => {
    const plan = allocateRefund([payment({ providerRef: null }), balance], 138_000);

    expect(plan.slices).toEqual([
      { paymentId: 'pay-balance', providerRef: '192036988', amountMinor: 110_400 },
    ]);
    expect(plan.unallocatedMinor).toBe(27_600);
  });

  it('TP-52 plans nothing at all when nothing is owed', () => {
    expect(allocateRefund([payment(), balance], 0)).toEqual({ slices: [], unallocatedMinor: 0 });
  });

  it('TP-52 plans nothing when there is no payment to take it out of', () => {
    expect(allocateRefund([], 27_600)).toEqual({ slices: [], unallocatedMinor: 27_600 });
  });

  it('TP-52 never plans more than it was asked for', () => {
    const plan = allocateRefund([payment(), balance], 1);

    expect(plannedRefundMinor(plan)).toBe(1);
  });
});
