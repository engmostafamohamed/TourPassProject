import { describe, expect, it } from 'vitest';

import { availabilityOf, seatsLeft, waitlistAvailable } from './seat-capacity.js';

const open = { seats: 16, seatsSold: 4, seatsOffered: 0, status: 'open' as const };

describe('seats on a departure', () => {
  it('counts what is left', () => {
    expect(seatsLeft(open)).toBe(12);
  });

  it('never reports a negative number, even if a row is somehow oversold', () => {
    // "Full" is still true and still stops the sale; "-2 seats left" is neither.
    expect(seatsLeft({ ...open, seatsSold: 18 })).toBe(0);
    expect(availabilityOf({ ...open, seatsSold: 18 }).full).toBe(true);
  });

  it('is full when every seat is sold', () => {
    expect(availabilityOf({ ...open, seatsSold: 16 })).toMatchObject({ seatsLeft: 0, full: true });
  });

  it('is full when closed, whatever the seats say', () => {
    expect(availabilityOf({ ...open, status: 'closed' })).toMatchObject({
      seatsLeft: 12,
      full: true,
    });
  });

  it('carries the guaranteed badge only when the departure is guaranteed', () => {
    expect(availabilityOf({ ...open, status: 'guaranteed' }).guaranteed).toBe(true);
    expect(availabilityOf(open).guaranteed).toBe(false);
  });

  it('does not count a seat a waitlist offer is holding', () => {
    // The offer email says "Seats held for you" (`TP-78`), so they are gone from what anybody
    // else may book — the same as a sold seat, and for the same reason.
    expect(seatsLeft({ ...open, seatsOffered: 3 })).toBe(9);
  });

  it('is full when the last free seats are all promised to the waitlist', () => {
    expect(availabilityOf({ ...open, seatsOffered: 12 })).toMatchObject({
      seatsLeft: 0,
      full: true,
    });
  });
});

describe('when to offer the waitlist', () => {
  it('offers it on a full departure that can still be booked', () => {
    expect(waitlistAvailable({ ...open, seatsSold: 16 }, true)).toBe(true);
  });

  it('does not offer it when seats are left', () => {
    expect(waitlistAvailable(open, true)).toBe(false);
  });

  it('does not offer it past the cut-off: nobody would ever write to that address', () => {
    expect(waitlistAvailable({ ...open, seatsSold: 16 }, false)).toBe(false);
  });

  it('does not offer it on a closed departure, which is not waiting for a seat', () => {
    expect(waitlistAvailable({ ...open, status: 'closed' }, true)).toBe(false);
  });

  it('offers it on a date whose last seats are held for somebody else', () => {
    // A party asking for a date that is full only because of a live offer may rightly wait for
    // it: if that offer lapses unused, they are exactly who it passes to.
    expect(waitlistAvailable({ ...open, seatsOffered: 12 }, true)).toBe(true);
  });
});
