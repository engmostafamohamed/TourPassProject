import { describe, expect, it } from 'vitest';

import { isSoldByNight, offerableNights, type AddonNight } from './addon-nights.js';

const TODAY = '2026-12-17';

const night = (date: string, seats: number, seatsSold: number, active = true): AddonNight => ({
  date,
  seats,
  seatsSold,
  active,
});

describe('offerableNights', () => {
  it('TP-43 offers a future night with seats left', () => {
    expect(offerableNights([night('2026-12-20', 40, 7)], TODAY)).toEqual([
      { date: '2026-12-20', seatsLeft: 33 },
    ]);
  });

  it('TP-43 offers tonight: the show has not been yet', () => {
    expect(offerableNights([night(TODAY, 40, 0)], TODAY)).toHaveLength(1);
  });

  it('TP-43 does not offer a night that has already been', () => {
    // Every one of the 21 nights the seed carries is in this state.
    expect(offerableNights([night('2026-11-18', 40, 3)], TODAY)).toEqual([]);
  });

  it('TP-43 does not offer a full night', () => {
    expect(offerableNights([night('2026-12-20', 40, 40)], TODAY)).toEqual([]);
  });

  it('TP-43 does not offer an oversold night', () => {
    expect(offerableNights([night('2026-12-20', 40, 42)], TODAY)).toEqual([]);
  });

  it('TP-43 does not offer a night switched off in the admin', () => {
    expect(offerableNights([night('2026-12-20', 40, 0, false)], TODAY)).toEqual([]);
  });

  it('TP-43 offers the nights soonest first, whatever order they arrive in', () => {
    const nights = [night('2027-01-04', 40, 0), night('2026-12-20', 40, 0), night('2026-12-28', 40, 0)];

    expect(offerableNights(nights, TODAY).map((n) => n.date)).toEqual([
      '2026-12-20',
      '2026-12-28',
      '2027-01-04',
    ]);
  });

  it('TP-43 keeps only the nights that qualify, out of a mixed list', () => {
    const nights = [
      night('2026-11-01', 40, 0), // gone
      night('2026-12-20', 40, 40), // full
      night('2026-12-21', 40, 38), // two left
      night('2026-12-22', 40, 0, false), // switched off
    ];

    expect(offerableNights(nights, TODAY)).toEqual([{ date: '2026-12-21', seatsLeft: 2 }]);
  });
});

describe('isSoldByNight', () => {
  it('TP-43 is true for an add-on with nights against it', () => {
    expect(isSoldByNight([night('2026-12-20', 40, 0)])).toBe(true);
  });

  it('TP-43 is true even when every night has gone: it is still sold by the night', () => {
    // The distinction matters. An event add-on with nothing left is not an ordinary add-on that
    // can be taken for the whole trip — it is one that cannot be taken at all.
    expect(isSoldByNight([night('2026-11-01', 40, 40)])).toBe(true);
  });

  it('TP-43 is false for an add-on nobody has put a night against', () => {
    expect(isSoldByNight([])).toBe(false);
  });
});
