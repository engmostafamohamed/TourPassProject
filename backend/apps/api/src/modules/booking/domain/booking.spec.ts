import { isDomainError } from '@tourpass/shared';
import { describe, expect, it } from 'vitest';

import { BookingStatus as PrismaBookingStatus } from '../../../generated/prisma/enums.js';
import {
  assertBookingMove,
  BOOKING_STATUSES,
  BOOKING_TRANSITIONS,
  canMoveBooking,
  isFinalBookingStatus,
  type BookingStatus,
} from './booking.js';

describe('TP-370 the booking status list', () => {
  // The guard that matters most in this file. `BookingStatus` is hand-written so the domain stays
  // testable without a database, and a hand-written copy of a database enum is exactly the fault
  // that shipped in TP-33: `catalog.prisma`'s comment said `classic, route, day`, a DTO enum
  // copied it, and the API then rejected `package` — the commonest type there is. If a status is
  // added to booking.prisma and not to this file, or the other way round, this fails.
  it('TP-370 holds exactly the statuses the database holds', () => {
    expect([...BOOKING_STATUSES].sort()).toEqual(Object.values(PrismaBookingStatus).sort());
  });

  it('TP-370 does not name draft, which D31 asked for and has never existed', () => {
    expect(BOOKING_STATUSES).not.toContain('draft' as BookingStatus);
    expect(BOOKING_STATUSES).toContain('pending_payment');
  });

  it('TP-370 lists a destination for every status, including the final ones', () => {
    for (const status of BOOKING_STATUSES) {
      expect(BOOKING_TRANSITIONS[status], status).toBeInstanceOf(Array);
    }
  });

  it('TP-370 never points at a status that does not exist', () => {
    for (const status of BOOKING_STATUSES) {
      for (const target of BOOKING_TRANSITIONS[status]) {
        expect(BOOKING_STATUSES, `${status} -> ${target}`).toContain(target);
      }
    }
  });
});

describe('TP-370 where a booking may go', () => {
  it('TP-370 moves a held booking to payment, or cancels it when the hold lapses', () => {
    expect(canMoveBooking('held', 'pending_payment')).toBe(true);
    expect(canMoveBooking('held', 'cancelled')).toBe(true);
  });

  // D31 §2 in one assertion: a booking is confirmed by a payment event, never by a screen.
  it('TP-370 confirms only from pending_payment, which is the whole point', () => {
    expect(canMoveBooking('pending_payment', 'confirmed')).toBe(true);

    for (const from of BOOKING_STATUSES) {
      if (from === 'pending_payment') continue;
      expect(canMoveBooking(from, 'confirmed'), `${from} -> confirmed`).toBe(false);
    }
  });

  // A failed card does not un-ask for the money, and the seeded data agrees: all four bookings
  // with a failed payment sit in pending_payment with heldUntil already null. A retry is a new
  // Payment row, not a trip backwards.
  it('TP-370 does not send a booking back to held after a failed payment', () => {
    expect(canMoveBooking('pending_payment', 'held')).toBe(false);
  });

  it('TP-370 completes or cancels a confirmed booking', () => {
    expect(canMoveBooking('confirmed', 'completed')).toBe(true);
    expect(canMoveBooking('confirmed', 'cancelled')).toBe(true);
  });

  it('TP-370 refuses to cancel a trip that has already happened', () => {
    expect(canMoveBooking('completed', 'cancelled')).toBe(false);
  });

  it('TP-370 never revives a cancelled booking', () => {
    for (const to of BOOKING_STATUSES) {
      expect(canMoveBooking('cancelled', to), `cancelled -> ${to}`).toBe(false);
    }
  });

  it('TP-370 treats completed and cancelled as final and nothing else as final', () => {
    expect(isFinalBookingStatus('completed')).toBe(true);
    expect(isFinalBookingStatus('cancelled')).toBe(true);
    expect(isFinalBookingStatus('held')).toBe(false);
    expect(isFinalBookingStatus('pending_payment')).toBe(false);
    expect(isFinalBookingStatus('confirmed')).toBe(false);
  });

  // Not a no-op: a command that re-confirms a confirmed booking has run twice or read a stale
  // row, and the quiet no-op is how a second confirmation email gets sent.
  it('TP-370 refuses a move to the status it is already in', () => {
    for (const status of BOOKING_STATUSES) {
      expect(canMoveBooking(status, status), `${status} -> ${status}`).toBe(false);
    }
  });
});

describe('TP-370 assertBookingMove', () => {
  it('TP-370 says nothing when the move is allowed', () => {
    expect(() => assertBookingMove('held', 'pending_payment')).not.toThrow();
  });

  it('TP-370 throws BOOKING_STATE_INVALID with what was allowed instead', () => {
    try {
      assertBookingMove('completed', 'cancelled');
      expect.unreachable('a completed booking cannot be cancelled');
    } catch (error) {
      if (!isDomainError(error)) throw error;

      expect(error.code).toBe('BOOKING_STATE_INVALID');
      expect(error.status).toBe(409);
      // The caller gets told what it could have asked for, so a 409 is actionable rather than
      // just a refusal. These are returned to the client, so they hold no private detail.
      expect(error.details).toEqual({ from: 'completed', to: 'cancelled', allowed: [] });
    }
  });

  it('TP-370 names both ends in the message a developer reads in a log', () => {
    expect(() => assertBookingMove('cancelled', 'confirmed')).toThrowError(
      'A booking cannot go from cancelled to confirmed.',
    );
  });
});
