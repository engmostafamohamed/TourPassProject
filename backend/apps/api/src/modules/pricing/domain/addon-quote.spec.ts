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
    const quote = addonQuote([], CATALOGUE, 2, 11);
    expect(quote.lines).toEqual([]);
    expect(quote.totalMinor).toBe(0);
  });

  it('charges a per-booking add-on once, however long the trip', () => {
    expect(addonQuote([{ code: 'photographer' }], CATALOGUE, 2, 11).totalMinor).toBe(9_000);
  });

  it('charges a per-person add-on by the traveller', () => {
    expect(addonQuote([{ code: 'balloon', qty: 2 }], CATALOGUE, 2, 11).totalMinor).toBe(24_000);
  });

  it('charges a per-day add-on by the day, for the group', () => {
    expect(addonQuote([{ code: 'car-suv' }], CATALOGUE, 2, 11).totalMinor).toBe(38_500);
  });

  it('charges a per-person-per-day add-on by both', () => {
    // $4 × 3 travellers × 11 days. Folded onto per_day it would have been $44 (D43).
    expect(addonQuote([{ code: 'insurance', qty: 3 }], CATALOGUE, 3, 11).totalMinor).toBe(13_200);
  });

  it('charges a per-person-per-night add-on by both', () => {
    // $65 × 2 travellers × 3 nights. Folded onto per_night it would have been $195.
    expect(addonQuote([{ code: 'hotel-cai-4' }], CATALOGUE, 2, 3).totalMinor).toBe(39_000);
  });

  it('adds several together', () => {
    const quote = addonQuote([{ code: 'balloon', qty: 3 }, { code: 'car-suv' }], CATALOGUE, 3, 11);
    expect(quote.lines).toHaveLength(2);
    expect(quote.totalMinor).toBe(74_500);
  });

  it('takes only the first from an exclusive group', () => {
    const quote = addonQuote([{ code: 'car-sedan' }, { code: 'car-suv' }], CATALOGUE, 2, 11);
    expect(quote.lines.map((line) => line.code)).toEqual(['car-sedan']);
    expect(quote.totalMinor).toBe(0);
  });

  it('takes the upgrade when the upgrade is picked first', () => {
    const quote = addonQuote([{ code: 'car-suv' }, { code: 'car-sedan' }], CATALOGUE, 2, 11);
    expect(quote.lines.map((line) => line.code)).toEqual(['car-suv']);
    expect(quote.totalMinor).toBe(38_500);
  });

  it('never charges for more travellers than there are', () => {
    expect(addonQuote([{ code: 'balloon', qty: 9 }], CATALOGUE, 2, 11).totalMinor).toBe(24_000);
  });

  it('charges for at least one traveller, and for at least one day', () => {
    expect(addonQuote([{ code: 'balloon', qty: 0 }], CATALOGUE, 2, 11).lines[0]?.qty).toBe(1);
    expect(addonQuote([{ code: 'car-suv' }], CATALOGUE, 2, 0).totalMinor).toBe(3_500);
  });

  it('charges a per-person add-on for the whole group when no quantity is given', () => {
    expect(addonQuote([{ code: 'balloon' }], CATALOGUE, 4, 11).lines[0]?.qty).toBe(4);
  });

  it('drops a pick the catalogue does not hold, rather than guessing a price', () => {
    const quote = addonQuote([{ code: 'no-such-addon' }, { code: 'photographer' }], CATALOGUE, 2, 11);
    expect(quote.lines).toHaveLength(1);
    expect(quote.totalMinor).toBe(9_000);
  });

  it('tracks what the add-ons cost TourPass alongside what they sell for', () => {
    const quote = addonQuote([{ code: 'balloon', qty: 2 }], CATALOGUE, 2, 11);
    expect(quote.totalMinor).toBe(24_000);
    expect(quote.costMinor).toBe(16_000);
  });
});
