import { describe, expect, it } from 'vitest';

import { pricingRulesOf } from './pricing-rules.js';
import {
  editsFrom,
  NO_PRICING_EDITS,
  pricingEditsProblem,
  rulesFrom,
  type PricingEdits,
} from './rule-edits.js';

const FULL: PricingEdits = {
  child: { on: true, ageFrom: 3, ageTo: 12, pct: 50 },
  single: { on: true, amountMinor: 18_000 },
  seasons: [
    { from: '2027-07-01', to: '2027-08-31', pct: 30 },
    { from: '2027-01-10', to: null, pct: -15 },
  ],
  tiers: [
    { minPax: 4, pct: 10 },
    { minPax: 8, pct: 20 },
  ],
  vehicle: { on: true, amountMinor: 24_000, capacity: 6 },
};

describe('rulesFrom and editsFrom', () => {
  it('TP-58 reopens exactly what was saved', () => {
    // The assertion this layer exists for: a form that cannot reopen its own save is a planner
    // typing a season twice. It goes through the rows, which is the shape the database holds.
    expect(editsFrom(rulesFrom(FULL))).toEqual(FULL);
  });

  it('reopens a programme with nothing configured as every switch off, with the defaults in the fields', () => {
    expect(editsFrom([])).toEqual(NO_PRICING_EDITS);
    expect(rulesFrom(NO_PRICING_EDITS)).toEqual([]);
  });

  it('stores no row for a rule that is switched off, however its fields are filled in', () => {
    const off: PricingEdits = {
      ...FULL,
      child: { on: false, ageFrom: 3, ageTo: 12, pct: 50 },
      single: { on: false, amountMinor: 18_000 },
      vehicle: { on: false, amountMinor: 24_000, capacity: 6 },
    };

    expect(rulesFrom(off).map((row) => row.kind)).toEqual(['season', 'season', 'group_tier', 'group_tier']);
  });

  it('produces rows the pricing engine reads back as the same rules', () => {
    // The other half of the round trip, and the one that matters to a price: `pricingRulesOf` is
    // what a quote is computed from, so a mapping the engine cannot read would preview a figure
    // nobody is ever charged.
    const pricing = pricingRulesOf(rulesFrom(FULL), 'package');

    expect(pricing.child).toEqual({ ageFrom: 3, ageTo: 12, pct: 50 });
    expect(pricing.single).toEqual({ amountMinor: 18_000 });
    expect(pricing.vehicle).toEqual({ priceMinor: 24_000, capacity: 6 });
    expect(pricing.seasons.map((season) => season.pct)).toEqual([-15, 30]);
    expect(pricing.tiers.map((tier) => tier.minPax)).toEqual([4, 8]);
  });

  it('leaves a day trip with no single-room rule however the form is filled in', () => {
    // A day trip has no night, so there is no room to have to yourself — the exclusion
    // `singleRoomRule` has made since `TP-36`, asserted here because the form still shows the
    // numbers and a planner may well have typed them before changing the kind.
    expect(pricingRulesOf(rulesFrom(FULL), 'day').single).toBeNull();
  });
});

describe('pricingEditsProblem', () => {
  it('accepts a full rule set and an empty one', () => {
    expect(pricingEditsProblem(FULL)).toBeNull();
    expect(pricingEditsProblem(NO_PRICING_EDITS)).toBeNull();
  });

  it.each([
    ['child.pct', { ...FULL, child: { ...FULL.child, pct: 0 } }],
    ['child.pct', { ...FULL, child: { ...FULL.child, pct: 101 } }],
    ['child.ageTo', { ...FULL, child: { ...FULL.child, ageFrom: 12, ageTo: 3 } }],
    ['single.amountMinor', { ...FULL, single: { on: true, amountMinor: 0 } }],
    // One reason, three paths: the season's rule is checked as a whole and the path names the
    // field that is actually wrong, so the form highlights the control a planner has to fix.
    ['seasons.0.from', { ...FULL, seasons: [{ from: '', to: null, pct: 30 }] }],
    ['seasons.0.to', { ...FULL, seasons: [{ from: '2027-07-01', to: '2027-06-01', pct: 30 }] }],
    ['seasons.0.pct', { ...FULL, seasons: [{ from: '2027-07-01', to: null, pct: 0 }] }],
    ['seasons.0.pct', { ...FULL, seasons: [{ from: '2027-07-01', to: null, pct: 500 }] }],
    ['tiers.0.pct', { ...FULL, tiers: [{ minPax: 1, pct: 10 }] }],
    ['tiers.0.pct', { ...FULL, tiers: [{ minPax: 4, pct: 95 }] }],
    [
      'tiers.1.minPax',
      {
        ...FULL,
        tiers: [
          { minPax: 4, pct: 10 },
          { minPax: 4, pct: 20 },
        ],
      },
    ],
    ['vehicle.amountMinor', { ...FULL, vehicle: { on: true, amountMinor: 0, capacity: 6 } }],
    ['vehicle.amountMinor', { ...FULL, vehicle: { on: true, amountMinor: 24_000, capacity: 0 } }],
  ])('refuses and names %s', (path, edits) => {
    expect(pricingEditsProblem(edits)?.fields[0]?.path).toBe(path);
  });

  it('allows a season that lowers the price', () => {
    // A quiet-season discount is a season, and the prototype's own bound is -90 to 300. A rule
    // that only ever added would make a low season impossible to express at all.
    expect(
      pricingEditsProblem({ ...FULL, seasons: [{ from: '2027-01-10', to: null, pct: -40 }] }),
    ).toBeNull();
  });

  it('checks nothing on a rule that is switched off', () => {
    expect(pricingEditsProblem({ ...FULL, single: { on: false, amountMinor: 0 } })).toBeNull();
    expect(pricingEditsProblem({ ...FULL, child: { on: false, ageFrom: 12, ageTo: 3, pct: 0 } })).toBeNull();
  });
});
