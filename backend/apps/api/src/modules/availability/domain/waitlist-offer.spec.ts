import { describe, expect, it } from 'vitest';

import { OFFER_HOURS, offerExpiresAt, planOffers } from './waitlist-offer.js';

const limits = { minPax: 1, maxPax: 12 };

const entry = (id: string, pax: number) => ({ id, pax });

describe('offerExpiresAt', () => {
  it('gives the party a day, which is what the criterion and the email both say', () => {
    const at = new Date('2026-12-27T09:00:00.000Z');

    expect(offerExpiresAt(at).toISOString()).toBe('2026-12-28T09:00:00.000Z');
    expect(OFFER_HOURS).toBe(24);
  });
});

describe('planOffers', () => {
  it('offers the oldest party that fits', () => {
    const plan = planOffers({
      seatsFree: 2,
      limits,
      entries: [entry('a', 2), entry('b', 2)],
    });

    expect(plan.offers).toEqual([{ entryId: 'a', seats: 2 }]);
    expect(plan.seatsLeftOver).toBe(0);
  });

  it('offers several parties at once when the freed seats stretch that far', () => {
    const plan = planOffers({
      seatsFree: 4,
      limits,
      entries: [entry('a', 2), entry('b', 1)],
    });

    expect(plan.offers).toEqual([
      { entryId: 'a', seats: 2 },
      { entryId: 'b', seats: 1 },
    ]);
    expect(plan.seatsLeftOver).toBe(1);
  });

  it('skips a party too large for what is left and keeps going', () => {
    // The whole of the criterion's "that fit": three seats free, a party of four waiting first
    // and a couple behind them. The couple get it, because the four were never in that queue —
    // there was never a seat for them in it. `pxRemind` does the same with a `return` inside its
    // loop, which continues rather than stops.
    const plan = planOffers({
      seatsFree: 3,
      limits,
      entries: [entry('big', 4), entry('pair', 2)],
    });

    expect(plan.offers).toEqual([{ entryId: 'pair', seats: 2 }]);
    expect(plan.seatsLeftOver).toBe(1);
  });

  it('stops looking once the seats are gone', () => {
    const plan = planOffers({
      seatsFree: 1,
      limits,
      entries: [entry('a', 1), entry('b', 1)],
    });

    expect(plan.offers).toEqual([{ entryId: 'a', seats: 1 }]);
    expect(plan.seatsLeftOver).toBe(0);
  });

  it('never offers a party larger than one booking may hold', () => {
    // 20 seats come free on a programme whose largest booking is 12. The party of 20 could not
    // book what it was offered, so it is not offered it — the same ceiling `fitsGroup` reports
    // and `POST /bookings` enforces (`D48`).
    const plan = planOffers({
      seatsFree: 20,
      limits: { minPax: 1, maxPax: 12 },
      entries: [entry('coach', 20), entry('family', 4)],
    });

    expect(plan.offers).toEqual([{ entryId: 'family', seats: 4 }]);
    expect(plan.seatsLeftOver).toBe(16);
  });

  it('offers nothing when no seats came free', () => {
    expect(planOffers({ seatsFree: 0, limits, entries: [entry('a', 1)] })).toEqual({
      offers: [],
      seatsLeftOver: 0,
    });
  });

  it('treats an oversold departure as having nothing to give rather than a negative', () => {
    expect(planOffers({ seatsFree: -2, limits, entries: [entry('a', 1)] })).toEqual({
      offers: [],
      seatsLeftOver: 0,
    });
  });

  it('offers nothing when nobody is waiting', () => {
    expect(planOffers({ seatsFree: 5, limits, entries: [] })).toEqual({
      offers: [],
      seatsLeftOver: 5,
    });
  });

  it('promises each seat once, so every party offered can book', () => {
    // The guarantee that makes an offer safe without a second lock: the sum of what is promised
    // can never exceed what was free.
    const plan = planOffers({
      seatsFree: 5,
      limits,
      entries: [entry('a', 2), entry('b', 2), entry('c', 2)],
    });

    const promised = plan.offers.reduce((total, offer) => total + offer.seats, 0);

    expect(promised).toBe(4);
    expect(promised + plan.seatsLeftOver).toBe(5);
  });
});
