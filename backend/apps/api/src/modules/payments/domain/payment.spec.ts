import { isDomainError } from '@tourpass/shared';
import { describe, expect, it } from 'vitest';

import { PaymentStatus as PrismaPaymentStatus } from '../../../generated/prisma/enums.js';
import {
  assertPaymentMove,
  canMovePayment,
  isFinalPaymentStatus,
  PAYMENT_STATUSES,
  PAYMENT_TRANSITIONS,
  type PaymentStatus,
} from './payment.js';

describe('TP-370 the payment status list', () => {
  // Same guard as booking.spec.ts, for the same reason: a hand-written copy of a database enum
  // is the fault TP-33 shipped. If payments.prisma gains a status and this file does not, or the
  // other way round, this fails.
  it('TP-370 holds exactly the statuses the database holds', () => {
    expect([...PAYMENT_STATUSES].sort()).toEqual(Object.values(PrismaPaymentStatus).sort());
  });

  it('TP-370 does not name initiated, which D31 asked for and has never existed', () => {
    expect(PAYMENT_STATUSES).not.toContain('initiated' as PaymentStatus);
    // D31 omitted this one, and payments.prisma has carried it since TP-88: a kiosk code that
    // stops being payable is not the same as a payment that failed.
    expect(PAYMENT_STATUSES).toContain('expired');
  });

  it('TP-370 never points at a status that does not exist', () => {
    for (const status of PAYMENT_STATUSES) {
      for (const target of PAYMENT_TRANSITIONS[status]) {
        expect(PAYMENT_STATUSES, `${status} -> ${target}`).toContain(target);
      }
    }
  });
});

describe('TP-370 where a payment may go', () => {
  it('TP-370 answers a pending payment three ways, all of them from outside', () => {
    expect([...PAYMENT_TRANSITIONS.pending].sort()).toEqual(['expired', 'failed', 'succeeded']);
  });

  it('TP-370 refunds only a payment whose money actually arrived', () => {
    expect(canMovePayment('succeeded', 'refunded')).toBe(true);

    for (const from of PAYMENT_STATUSES) {
      if (from === 'succeeded') continue;
      expect(canMovePayment(from, 'refunded'), `${from} -> refunded`).toBe(false);
    }
  });

  it('TP-370 does not refund the same payment twice', () => {
    expect(canMovePayment('refunded', 'refunded')).toBe(false);
    expect(isFinalPaymentStatus('refunded')).toBe(true);
  });

  // A provider that reports success after reporting failure is contradicting itself. The amount
  // a person was told they were not charged is not a number to quietly change.
  it('TP-370 refuses to turn a failed payment into a successful one', () => {
    expect(canMovePayment('failed', 'succeeded')).toBe(false);
    expect(canMovePayment('expired', 'succeeded')).toBe(false);
  });

  it('TP-370 does not retry a payment in place: a retry is a new row', () => {
    expect(canMovePayment('failed', 'pending')).toBe(false);
    expect(canMovePayment('expired', 'pending')).toBe(false);
  });

  it('TP-370 treats failed, expired and refunded as final, and pending and succeeded as not', () => {
    expect(isFinalPaymentStatus('failed')).toBe(true);
    expect(isFinalPaymentStatus('expired')).toBe(true);
    expect(isFinalPaymentStatus('refunded')).toBe(true);
    expect(isFinalPaymentStatus('pending')).toBe(false);
    expect(isFinalPaymentStatus('succeeded')).toBe(false);
  });

  // This one matters more than its booking twin. A provider resends events, and a resent
  // "succeeded" must be recognised as a repeat and ignored (providerEventId is unique, TP-101) —
  // not waved through here. One of those credits the booking once; the other credits it twice.
  it('TP-370 refuses a move to the status it is already in', () => {
    for (const status of PAYMENT_STATUSES) {
      expect(canMovePayment(status, status), `${status} -> ${status}`).toBe(false);
    }
  });
});

describe('TP-370 assertPaymentMove', () => {
  it('TP-370 says nothing when the move is allowed', () => {
    expect(() => assertPaymentMove('pending', 'succeeded')).not.toThrow();
  });

  it('TP-370 throws PAYMENT_STATE_INVALID with what was allowed instead', () => {
    try {
      assertPaymentMove('failed', 'succeeded');
      expect.unreachable('a failed payment cannot become a successful one');
    } catch (error) {
      if (!isDomainError(error)) throw error;

      expect(error.code).toBe('PAYMENT_STATE_INVALID');
      expect(error.status).toBe(409);
      expect(error.details).toEqual({ from: 'failed', to: 'succeeded', allowed: [] });
    }
  });

  it('TP-370 tells a caller refunding a pending payment what it could have asked for', () => {
    try {
      assertPaymentMove('pending', 'refunded');
      expect.unreachable('money that has not arrived cannot go back');
    } catch (error) {
      if (!isDomainError(error)) throw error;

      expect(error.details?.allowed).toEqual(['succeeded', 'failed', 'expired']);
    }
  });
});
