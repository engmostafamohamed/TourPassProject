import { describe, expect, it } from 'vitest';

import { vehicleListPriceOf, vehiclePriceOf, vehiclesFor, type VehicleRule } from './vehicle.js';

const RULE: VehicleRule = { priceMinor: 26_000, capacity: 4 };

describe('vehiclesFor', () => {
  it('fits a small group into one', () => {
    expect(vehiclesFor(3, RULE)).toBe(1);
  });

  it('fills one exactly', () => {
    expect(vehiclesFor(4, RULE)).toBe(1);
  });

  it('needs a second for one traveller over', () => {
    expect(vehiclesFor(5, RULE)).toBe(2);
  });

  it('is at least one, even for nobody', () => {
    expect(vehiclesFor(0, RULE)).toBe(1);
  });

  it('is none at all on a programme priced by the seat', () => {
    expect(vehiclesFor(5, null)).toBe(0);
  });
});

describe('vehiclePriceOf', () => {
  it('charges per vehicle', () => {
    expect(vehiclePriceOf(2, RULE, 0, 0)).toBe(52_000);
  });

  it('raises the price in high season', () => {
    expect(vehiclePriceOf(1, RULE, 25, 0)).toBe(32_500);
  });

  it('applies a deal to the cars', () => {
    expect(vehiclePriceOf(2, RULE, 0, 20)).toBe(41_600);
  });

  it('rounds once, over season and deal together', () => {
    // 1 × $260 × 1.25 × 0.85 = $276.25, charged as $276 — not $325 × 0.85 rounded twice.
    expect(vehiclePriceOf(1, RULE, 25, 15)).toBe(27_600);
  });

  it('is nothing on a programme priced by the seat', () => {
    expect(vehiclePriceOf(2, null, 25, 20)).toBe(0);
  });
});

describe('vehicleListPriceOf', () => {
  it('ignores the season and the deal', () => {
    expect(vehicleListPriceOf(2, RULE)).toBe(52_000);
  });
});
