import { describe, expect, it } from 'vitest';

import { NO_PRICING, type ProgrammePricing } from './pricing-rules.js';
import { quote, type Travellers } from './quote.js';

/**
 * The 40 rows of `test/golden/prototype-quotes.json` already compare this function against the
 * prototype field by field, and they are the reference D17 asks for. What is here instead is
 * what those rows cannot show: the order the rules are applied in, stated once in a case built
 * to make a different order give a different answer, and the edges the prototype's own fixtures
 * never reach.
 */

const alone = (over: Partial<Travellers> = {}): Travellers => ({
  adults: 1,
  children: 0,
  infants: 0,
  singleRooms: 0,
  ...over,
});

describe('quote', () => {
  describe('with no rule configured at all — which is every seeded programme', () => {
    it('is the list price, once per adult', () => {
      const result = quote(
        alone({ adults: 2 }),
        {
          listPriceMinor: 134_000,
          pricing: NO_PRICING,
          dealOffPct: 0,
        },
        null,
      );

      expect(result.tripMinor).toBe(268_000);
      expect(result.totalMinor).toBe(268_000);
      expect(result.perVehicle).toBe(false);
      expect(result.beforeDiscountMinor).toBe(268_000);
    });

    it('leaves the children uncounted and uncharged', () => {
      const result = quote(
        alone({ adults: 2, children: 2 }),
        {
          listPriceMinor: 134_000,
          pricing: NO_PRICING,
          dealOffPct: 0,
        },
        null,
      );

      expect(result.children).toBe(0);
      expect(result.pax).toBe(2);
      expect(result.tripMinor).toBe(268_000);
    });

    it('still reports what a child would pay, so a page can show it', () => {
      const result = quote(alone(), { listPriceMinor: 134_000, pricing: NO_PRICING, dealOffPct: 0 }, null);
      expect(result.childMinor).toBe(93_800);
    });
  });

  it('carries infants free and never counts them as heads', () => {
    const result = quote(
      alone({ adults: 2, infants: 2 }),
      {
        listPriceMinor: 134_000,
        pricing: NO_PRICING,
        dealOffPct: 0,
      },
      null,
    );

    expect(result.infants).toBe(2);
    expect(result.pax).toBe(2);
    expect(result.tripMinor).toBe(268_000);
  });

  describe('the order the rules are applied in', () => {
    // $100 a seat, +25% in season, −20% for the group, −50% on the deal, children at 50%.
    const pricing: ProgrammePricing = {
      child: { ageFrom: 2, ageTo: 11, pct: 50 },
      single: null,
      seasons: [{ from: '2027-01-01', to: '2027-01-31', pct: 25 }],
      tiers: [{ minPax: 2, pct: 20 }],
      vehicle: null,
    };

    it('raises by the season, then discounts the tier, then the deal, then takes the child share', () => {
      const result = quote(
        alone({ adults: 1, children: 1 }),
        {
          listPriceMinor: 10_000,
          pricing,
          dealOffPct: 50,
        },
        '2027-01-15',
      );

      // 100 → ×1.25 = 125 → ×0.80 = 100 → ×0.50 = 50 an adult, and half of that for the child.
      expect(result.adultFullMinor).toBe(10_000);
      expect(result.adultMinor).toBe(5_000);
      expect(result.childMinor).toBe(2_500);
      expect(result.tripMinor).toBe(7_500);
    });

    it('counts the child towards the group tier, because this programme charges for children', () => {
      const result = quote(
        alone({ adults: 1, children: 1 }),
        {
          listPriceMinor: 10_000,
          pricing,
          dealOffPct: 0,
        },
        '2027-02-15',
      );

      expect(result.pax).toBe(2);
      expect(result.tierPct).toBe(20);
    });

    it('reaches no tier with one adult alone', () => {
      const result = quote(alone(), { listPriceMinor: 10_000, pricing, dealOffPct: 0 }, '2027-02-15');
      expect(result.tierPct).toBe(0);
      expect(result.tripMinor).toBe(10_000);
    });

    it('applies no season to a visitor who has not chosen a date', () => {
      const result = quote(alone(), { listPriceMinor: 10_000, pricing, dealOffPct: 0 }, null);
      expect(result.seasonPct).toBe(0);
      expect(result.adultFullMinor).toBe(10_000);
    });
  });

  describe('a single room', () => {
    const pricing: ProgrammePricing = {
      ...NO_PRICING,
      single: { amountMinor: 24_000 },
    };

    it('is added after every discount, because it is a cost and not a price', () => {
      const result = quote(
        alone({ adults: 2, singleRooms: 1 }),
        {
          listPriceMinor: 78_000,
          pricing,
          dealOffPct: 50,
        },
        null,
      );

      expect(result.tripMinor).toBe(78_000);
      expect(result.singleSupplementMinor).toBe(24_000);
      expect(result.totalMinor).toBe(102_000);
    });

    it('counts in the rack-rate total too, so the saving shown is the discount and not the room', () => {
      const result = quote(
        alone({ adults: 2, singleRooms: 1 }),
        {
          listPriceMinor: 78_000,
          pricing,
          dealOffPct: 50,
        },
        null,
      );

      expect(result.beforeDiscountMinor).toBe(180_000);
    });
  });

  describe('a trip sold by the vehicle', () => {
    const pricing: ProgrammePricing = {
      ...NO_PRICING,
      vehicle: { priceMinor: 26_000, capacity: 4 },
    };

    it('charges per vehicle and reports the cost per head', () => {
      const result = quote(alone({ adults: 5 }), { listPriceMinor: 9_500, pricing, dealOffPct: 0 }, null);

      expect(result.perVehicle).toBe(true);
      expect(result.vehicles).toBe(2);
      expect(result.tripMinor).toBe(52_000);
      expect(result.adultMinor).toBe(10_400);
    });

    it('does not divide by a group of nobody', () => {
      const result = quote(alone({ adults: 0 }), { listPriceMinor: 9_500, pricing, dealOffPct: 0 }, null);

      expect(result.pax).toBe(0);
      expect(result.vehicles).toBe(1);
      expect(result.adultMinor).toBe(26_000);
      expect(Number.isFinite(result.adultMinor)).toBe(true);
    });
  });

  it('charges nothing for nobody on a trip sold by the seat', () => {
    const result = quote(
      alone({ adults: 0 }),
      {
        listPriceMinor: 134_000,
        pricing: NO_PRICING,
        dealOffPct: 0,
      },
      null,
    );

    expect(result.pax).toBe(0);
    expect(result.totalMinor).toBe(0);
  });

  it('never reads a negative traveller count as money owed back', () => {
    const result = quote(
      alone({ adults: -3, infants: -1 }),
      {
        listPriceMinor: 134_000,
        pricing: NO_PRICING,
        dealOffPct: 0,
      },
      null,
    );

    expect(result.adults).toBe(0);
    expect(result.infants).toBe(0);
    expect(result.totalMinor).toBe(0);
  });
});
