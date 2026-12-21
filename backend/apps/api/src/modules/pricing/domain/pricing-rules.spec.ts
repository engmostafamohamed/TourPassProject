import { describe, expect, it } from 'vitest';

import { PricingRuleKind as PrismaPricingRuleKind } from '../../../generated/prisma/enums.js';
import { PRICING_RULES, pricingRulesOf, type PricingRuleRow } from './pricing-rules.js';
import { PRICING_RULE_KINDS } from './rules/rule.js';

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

/**
 * What the `PricingRule` interface is for (`TP-98`).
 *
 * Splitting the parsing into one file per rule is only worth something if nothing can fall out of
 * the split unnoticed. These two are the guards that make it safe: the first says the kinds this
 * module believes in are the kinds the database stores, the second says each of those has a rule
 * that reads it.
 */
describe('TP-98 every kind the database stores has a rule that reads it', () => {
  // The same guard `booking.spec.ts` puts on the status list, for the same reason. `TP-33` shipped
  // a DTO enum copied from a stale comment in `catalog.prisma`, and the API then rejected
  // `package` — the commonest programme type there is. A hand-written copy of a database enum is
  // only safe while something asserts it is still a copy.
  it('TP-98 holds exactly the kinds the database holds', () => {
    expect([...PRICING_RULE_KINDS].sort()).toEqual(Object.values(PrismaPricingRuleKind).sort());
  });

  it('TP-98 has one rule per kind, and no rule for a kind that does not exist', () => {
    expect(PRICING_RULES.map((rule) => rule.kind).sort()).toEqual([...PRICING_RULE_KINDS].sort());
  });

  // A kind read by two rules would be read twice and reported once, and which of the two won
  // would depend on the order of this list.
  it('TP-98 reads each kind exactly once', () => {
    const kinds = PRICING_RULES.map((rule) => rule.kind);
    expect(new Set(kinds).size).toBe(kinds.length);
  });

  // A rule is handed the rows of its own kind and nothing else, so it never has to ask. If the
  // filtering in `pricingRulesOf` were dropped, a child rule would read a season row's nulls and
  // answer the defaults instead of null — a quote reporting a rule the programme does not have.
  it('TP-98 hands a rule only the rows of its own kind', () => {
    const rules = pricingRulesOf(
      [
        row({ kind: 'season', fromDate: '2026-12-20', pct: 25 }),
        row({ kind: 'group_tier', minPax: 4, pct: 5 }),
      ],
      'package',
    );

    expect(rules.child).toBeNull();
    expect(rules.single).toBeNull();
    expect(rules.vehicle).toBeNull();
  });
});
