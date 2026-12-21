import { describe, expect, it } from 'vitest';

import { BOOKING_STATUSES, type BookingStatus } from './booking.js';
import { canHoldLapse, HOLDABLE_STATUSES, isHoldExpired, seatsHeldBy } from './hold.js';

/** `UC-J01` (`TP-76`): which bookings a hold lapses in, and when. */

const at = (iso: string): Date => new Date(iso);
const NOON = at('2027-03-06T12:00:00.000Z');

describe('TP-76 which statuses a hold lapses in', () => {
  it('is held and pending_payment, and nothing else', () => {
    // Spelled out rather than derived, so changing the list is a deliberate edit to a test.
    expect([...HOLDABLE_STATUSES]).toEqual(['held', 'pending_payment']);
  });

  it('names only statuses the booking state machine has', () => {
    // The same guard `booking.spec.ts` puts on the status list itself: a domain file that
    // copies an enum is the `TP-33` fault waiting to happen.
    for (const status of HOLDABLE_STATUSES) {
      expect(BOOKING_STATUSES).toContain(status);
    }
  });

  it('leaves every other status alone', () => {
    const others = BOOKING_STATUSES.filter(
      (status) => !(HOLDABLE_STATUSES as readonly BookingStatus[]).includes(status),
    );

    expect(others).toEqual(['confirmed', 'completed', 'cancelled']);
    for (const status of others) expect(canHoldLapse(status)).toBe(false);
  });
});

describe('TP-76 when a hold has run out', () => {
  it('has run out once the moment it ends is reached', () => {
    expect(isHoldExpired({ status: 'held', heldUntil: NOON }, NOON)).toBe(true);
  });

  it('has not run out a millisecond before', () => {
    expect(isHoldExpired({ status: 'held', heldUntil: NOON }, at('2027-03-06T11:59:59.999Z'))).toBe(false);
  });

  it('has run out a millisecond after', () => {
    expect(isHoldExpired({ status: 'held', heldUntil: NOON }, at('2027-03-06T12:00:00.001Z'))).toBe(true);
  });

  it('counts a booking that reached the checkout and stopped there', () => {
    // The one this job would have missed: starting a payment does not extend the hold.
    expect(
      isHoldExpired({ status: 'pending_payment', heldUntil: NOON }, at('2027-03-07T00:00:00.000Z')),
    ).toBe(true);
  });

  it('never expires a booking with no hold on it', () => {
    // Either the money arrived and the hold was cleared, or no seats were taken at all.
    expect(isHoldExpired({ status: 'held', heldUntil: null }, at('2030-01-01T00:00:00.000Z'))).toBe(false);
  });

  it('never expires a confirmed booking, even with a hold still written on it', () => {
    // Belt and braces: `heldUntil` is cleared on confirmation, so this should not arise — and if
    // it ever does, the seats of a paid booking are the last thing to give away.
    expect(isHoldExpired({ status: 'confirmed', heldUntil: NOON }, at('2027-04-01T00:00:00.000Z'))).toBe(
      false,
    );
  });

  it('never expires a cancelled booking whose seats already went back', () => {
    expect(isHoldExpired({ status: 'cancelled', heldUntil: NOON }, at('2027-04-01T00:00:00.000Z'))).toBe(
      false,
    );
  });
});

describe('TP-76 how many seats go back', () => {
  it('counts adults and children', () => {
    expect(seatsHeldBy({ adults: 2, children: 2 })).toBe(4);
  });

  it('counts no infants, because none was ever taken', () => {
    expect(seatsHeldBy({ adults: 2, children: 0 })).toBe(2);
  });

  it('gives nothing back for a booking the quote charged nobody for', () => {
    expect(seatsHeldBy({ adults: 0, children: 0 })).toBe(0);
  });

  it('never returns a negative number', () => {
    expect(seatsHeldBy({ adults: -1, children: -5 })).toBe(0);
  });
});
