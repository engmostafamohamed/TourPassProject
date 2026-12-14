import { describe, expect, it } from 'vitest';

import { pricingRulesOf, type PricingRuleRow } from './pricing-rules.js';

const row = (over: Partial<PricingRuleRow>): PricingRuleRow => ({
  kind: 'season',
  fromDate: null,
  toDate: null,
  minPax: null,
  childAgeFrom: null,
  childAgeTo: null,
  pct: null,
  amountMinor: null,
  vehicleCapacity: null,
  ...over,
});

describe('pricingRulesOf', () => {
  it('gives an empty rule set for a programme with no rules — which is all twelve of them today', () => {
    expect(pricingRulesOf([], 'package')).toEqual({
      child: null,
      single: null,
      seasons: [],
      tiers: [],
      vehicle: null,
    });
  });

  describe('the child rule', () => {
    it('reads the ages and the share', () => {
      const rules = pricingRulesOf(
        [row({ kind: 'child', childAgeFrom: 3, childAgeTo: 12, pct: 65 })],
        'package',
      );
      expect(rules.child).toEqual({ ageFrom: 3, ageTo: 12, pct: 65 });
    });

    it('falls back to 2–11 at 70% for a row that names none of them', () => {
      expect(pricingRulesOf([row({ kind: 'child' })], 'package').child).toEqual({
        ageFrom: 2,
        ageTo: 11,
        pct: 70,
      });
    });

    it('clamps a share outside 0–100', () => {
      expect(pricingRulesOf([row({ kind: 'child', pct: 140 })], 'package').child?.pct).toBe(100);
      expect(pricingRulesOf([row({ kind: 'child', pct: -5 })], 'package').child?.pct).toBe(0);
    });
  });

  describe('the single-room rule', () => {
    it('reads the supplement', () => {
      expect(pricingRulesOf([row({ kind: 'single_room', amountMinor: 24_000 })], 'package').single).toEqual({
        amountMinor: 24_000,
      });
    });

    it('is dropped on a day trip, which has no night to be alone for', () => {
      expect(pricingRulesOf([row({ kind: 'single_room', amountMinor: 24_000 })], 'day').single).toBeNull();
    });

    it('survives on a route, which does have nights', () => {
      expect(
        pricingRulesOf([row({ kind: 'single_room', amountMinor: 24_000 })], 'route').single,
      ).not.toBeNull();
    });
  });

  describe('seasons', () => {
    it('orders them by start date, whatever order the rows arrive in', () => {
      const rules = pricingRulesOf(
        [
          row({ kind: 'season', fromDate: '2027-06-01', toDate: '2027-08-31', pct: -10 }),
          row({ kind: 'season', fromDate: '2026-12-20', toDate: '2027-01-05', pct: 25 }),
        ],
        'package',
      );
      expect(rules.seasons.map((season) => season.from)).toEqual(['2026-12-20', '2027-06-01']);
    });

    it('treats a season with no end as one day long', () => {
      const rules = pricingRulesOf([row({ kind: 'season', fromDate: '2027-01-07', pct: 30 })], 'package');
      expect(rules.seasons[0]).toEqual({ from: '2027-01-07', to: '2027-01-07', pct: 30 });
    });

    it('drops a season of 0%, which would be reported as a rule that fired', () => {
      expect(
        pricingRulesOf([row({ kind: 'season', fromDate: '2027-01-07', pct: 0 })], 'package').seasons,
      ).toEqual([]);
    });

    it('drops a season with no start date to run from', () => {
      expect(
        pricingRulesOf([row({ kind: 'season', toDate: '2027-01-07', pct: 25 })], 'package').seasons,
      ).toEqual([]);
    });
  });

  describe('group tiers', () => {
    it('orders them by head count', () => {
      const rules = pricingRulesOf(
        [row({ kind: 'group_tier', minPax: 8, pct: 10 }), row({ kind: 'group_tier', minPax: 4, pct: 5 })],
        'package',
      );
      expect(rules.tiers).toEqual([
        { minPax: 4, pct: 5 },
        { minPax: 8, pct: 10 },
      ]);
    });

    it('drops a tier for a single traveller, which is a price and not a group discount', () => {
      expect(pricingRulesOf([row({ kind: 'group_tier', minPax: 1, pct: 5 })], 'package').tiers).toEqual([]);
    });

    it('drops a tier of 0% or less', () => {
      expect(pricingRulesOf([row({ kind: 'group_tier', minPax: 4, pct: 0 })], 'package').tiers).toEqual([]);
    });
  });

  describe('the vehicle rule', () => {
    it('reads the price and the capacity', () => {
      expect(
        pricingRulesOf([row({ kind: 'vehicle', amountMinor: 26_000, vehicleCapacity: 6 })], 'day').vehicle,
      ).toEqual({ priceMinor: 26_000, capacity: 6 });
    });

    it('carries four to a vehicle when the row does not say', () => {
      expect(pricingRulesOf([row({ kind: 'vehicle', amountMinor: 26_000 })], 'day').vehicle?.capacity).toBe(
        4,
      );
    });

    it('keeps a free vehicle, so the mistake shows rather than reverting to a seat price', () => {
      expect(pricingRulesOf([row({ kind: 'vehicle' })], 'day').vehicle).toEqual({
        priceMinor: 0,
        capacity: 4,
      });
    });
  });

  it('reads every rule off one programme at once', () => {
    const rules = pricingRulesOf(
      [
        row({ kind: 'child', pct: 65 }),
        row({ kind: 'single_room', amountMinor: 9_000 }),
        row({ kind: 'season', fromDate: '2026-12-20', toDate: '2027-01-05', pct: 25 }),
        row({ kind: 'group_tier', minPax: 4, pct: 5 }),
        row({ kind: 'group_tier', minPax: 8, pct: 12 }),
      ],
      'package',
    );
    expect(rules.child?.pct).toBe(65);
    expect(rules.single?.amountMinor).toBe(9_000);
    expect(rules.seasons).toHaveLength(1);
    expect(rules.tiers).toHaveLength(2);
    expect(rules.vehicle).toBeNull();
  });
});
