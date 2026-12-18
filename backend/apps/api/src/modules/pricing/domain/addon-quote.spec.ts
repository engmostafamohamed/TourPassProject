import { describe, expect, it } from 'vitest';

import { addonQuote, type AddonPrice } from './addon-quote.js';

/** The seed's own add-ons, at the prices the golden file was generated against. */
const CATALOGUE: AddonPrice[] = [
  { code: 'photographer', priceMinor: 9_000, costMinor: 0, unit: 'per_group', exclusiveGroup: null },
  { code: 'balloon', priceMinor: 12_000, costMinor: 8_000, unit: 'per_person', exclusiveGroup: null },
  { code: 'car-sedan', priceMinor: 0, costMinor: 0, unit: 'per_group', exclusiveGroup: 'car' },
  { code: 'car-suv', priceMinor: 3_500, costMinor: 2_200, unit: 'per_day', exclusiveGroup: 'car' },
  { code: 'insurance', priceMinor: 400, costMinor: 0, unit: 'per_person_per_day', exclusiveGroup: null },
  {
    code: 'hotel-cai-4',
    priceMinor: 6_500,
    costMinor: 4_500,
    unit: 'per_person_per_night',
    exclusiveGroup: null,
  },
];

describe('addonQuote', () => {
  it('charges nothing for nothing', () => {
    const quote = addonQuote([], CATALOGUE, 2, { days: 11, nights: 10 });
    expect(quote.lines).toEqual([]);
    expect(quote.totalMinor).toBe(0);
  });

  it('charges a per-booking add-on once, however long the trip', () => {
    expect(addonQuote([{ code: 'photographer' }], CATALOGUE, 2, { days: 11, nights: 10 }).totalMinor).toBe(
      9_000,
    );
  });

  it('charges a per-person add-on by the traveller', () => {
    expect(addonQuote([{ code: 'balloon', qty: 2 }], CATALOGUE, 2, { days: 11, nights: 10 }).totalMinor).toBe(
      24_000,
    );
  });

  it('charges a per-day add-on by the day, for the group', () => {
    expect(addonQuote([{ code: 'car-suv' }], CATALOGUE, 2, { days: 11, nights: 10 }).totalMinor).toBe(38_500);
  });

  it('charges a per-person-per-day add-on by both', () => {
    // $4 × 3 travellers × 11 days. Folded onto per_day it would have been $44 (D43).
    expect(
      addonQuote([{ code: 'insurance', qty: 3 }], CATALOGUE, 3, { days: 11, nights: 10 }).totalMinor,
    ).toBe(13_200);
  });

  it('charges a per-person-per-night add-on by the travellers and the NIGHTS', () => {
    // $65 x 2 travellers x 2 nights. **This test used to say three nights** for a three-day trip
    // and assert $390 — it encoded the off-by-one it was meant to catch, because `addonQuote`
    // took one number and used it for day units and night units alike. A three-day trip has two
    // nights, and the prototype's `compQty` says so outright: `personnight` is `pax * n`.
    expect(addonQuote([{ code: 'hotel-cai-4' }], CATALOGUE, 2, { days: 3, nights: 2 }).totalMinor).toBe(
      26_000,
    );
  });

  it('charges a per-day add-on by the DAYS, which is one more than the nights', () => {
    // The pair that makes the distinction visible. Same trip, same catalogue: the guide is billed
    // for three days and the hotel for two nights, and nothing can fold them onto one number
    // again without one of these two failing.
    const quote = addonQuote([{ code: 'car-suv' }, { code: 'hotel-cai-4' }], CATALOGUE, 2, {
      days: 3,
      nights: 2,
    });

    expect(quote.lines.find((line) => line.code === 'car-suv')?.days).toBe(3);
    expect(quote.lines.find((line) => line.code === 'hotel-cai-4')?.days).toBe(2);
  });

  it('charges one night on a day trip, which has none', () => {
    // A day trip has nights: 0. Charging nothing would hide a catalogue that should not have
    // offered a night-priced extra on a day trip in the first place.
    expect(addonQuote([{ code: 'hotel-cai-4' }], CATALOGUE, 1, { days: 1, nights: 0 }).lines[0]?.days).toBe(
      1,
    );
  });

  it('adds several together', () => {
    const quote = addonQuote([{ code: 'balloon', qty: 3 }, { code: 'car-suv' }], CATALOGUE, 3, {
      days: 11,
      nights: 10,
    });
    expect(quote.lines).toHaveLength(2);
    expect(quote.totalMinor).toBe(74_500);
  });

  it('takes only the first from an exclusive group', () => {
    const quote = addonQuote([{ code: 'car-sedan' }, { code: 'car-suv' }], CATALOGUE, 2, {
      days: 11,
      nights: 10,
    });
    expect(quote.lines.map((line) => line.code)).toEqual(['car-sedan']);
    expect(quote.totalMinor).toBe(0);
  });

  it('takes the upgrade when the upgrade is picked first', () => {
    const quote = addonQuote([{ code: 'car-suv' }, { code: 'car-sedan' }], CATALOGUE, 2, {
      days: 11,
      nights: 10,
    });
    expect(quote.lines.map((line) => line.code)).toEqual(['car-suv']);
    expect(quote.totalMinor).toBe(38_500);
  });

  it('never charges for more travellers than there are', () => {
    expect(addonQuote([{ code: 'balloon', qty: 9 }], CATALOGUE, 2, { days: 11, nights: 10 }).totalMinor).toBe(
      24_000,
    );
  });

  it('charges for at least one traveller, and for at least one day', () => {
    expect(
      addonQuote([{ code: 'balloon', qty: 0 }], CATALOGUE, 2, { days: 11, nights: 10 }).lines[0]?.qty,
    ).toBe(1);
    expect(addonQuote([{ code: 'car-suv' }], CATALOGUE, 2, { days: 0, nights: 0 }).totalMinor).toBe(3_500);
  });

  it('charges a per-person add-on for the whole group when no quantity is given', () => {
    expect(addonQuote([{ code: 'balloon' }], CATALOGUE, 4, { days: 11, nights: 10 }).lines[0]?.qty).toBe(4);
  });

  it('drops a pick the catalogue does not hold, rather than guessing a price', () => {
    const quote = addonQuote([{ code: 'no-such-addon' }, { code: 'photographer' }], CATALOGUE, 2, {
      days: 11,
      nights: 10,
    });
    expect(quote.lines).toHaveLength(1);
    expect(quote.totalMinor).toBe(9_000);
  });

  it('tracks what the add-ons cost TourPass alongside what they sell for', () => {
    const quote = addonQuote([{ code: 'balloon', qty: 2 }], CATALOGUE, 2, { days: 11, nights: 10 });
    expect(quote.totalMinor).toBe(24_000);
    expect(quote.costMinor).toBe(16_000);
  });
});
