/**
 * The check D17 exists for: our pricing engine against the prototype's own answers.
 *
 * `prototype-quotes.json` was not written by hand and is not read off a screen — the prototype's
 * `pxQuote` and `addonQuote` were loaded and asked (`pnpm --filter @tourpass/api
 * golden:generate`). So when a row below fails, the engine is wrong, not the row.
 *
 * Every one of the 40 rows is compared field by field. The fixtures carry their pricing rules as
 * the programme editor writes them, and this file turns them into `pricing_rules` rows first, so
 * the mapping the database will do is part of what is being checked rather than bypassed.
 *
 * **One field is deliberately not compared: `balanceDueDaysBeforeStart`.** The prototype falls
 * back to a literal 2 and never reads `settings.balanceDays`, which says 14; our column default
 * is 14 and the engine holds no default of its own, so the number is an input here and echoing
 * it back would assert nothing (D43 ruling 2). What the balance *date* is made of is checked in
 * `src/modules/pricing/domain/deposit.spec.ts`.
 */
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

import { describe, expect, it } from 'vitest';

import { addonQuote, type AddonPrice, type AddonUnit } from '../../src/modules/pricing/domain/addon-quote.js';
import { amountsDue } from '../../src/modules/pricing/domain/deposit.js';
import { pricingRulesOf, type PricingRuleRow } from '../../src/modules/pricing/domain/pricing-rules.js';
import { quote } from '../../src/modules/pricing/domain/quote.js';

const REPO = join(__dirname, '..', '..', '..', '..', '..');

/** Whole dollars in the file; minor units in the engine. */
const minor = (usd: number): number => Math.round(usd * 100);

interface Row {
  name: string;
  given: {
    programme: { id: string; type: string; listUsd: number; pricing: PrototypePricing };
    travellers: {
      date?: string;
      adults: number;
      children?: number;
      infants?: number;
      singles?: number;
      off?: number;
    };
    addons: { id: string; qty?: number }[];
    days: number;
  };
  expect: Record<string, number | boolean>;
}

/** The shape the prototype's programme editor saves under `x.pricing`. */
interface PrototypePricing {
  child?: { on?: boolean; from?: number; to?: number; pct?: number };
  single?: { on?: boolean; usd?: number };
  seasons?: { from: string; to?: string; pct: number }[];
  tiers?: { min: number; pct: number }[];
  vehicle?: { on?: boolean; usd?: number; cap?: number };
  depositPct?: number;
  balanceDays?: number;
}

const golden = JSON.parse(readFileSync(join(__dirname, 'prototype-quotes.json'), 'utf8')) as {
  cases: number;
  rows: Row[];
};

/** `pxPricing`'s own fallbacks, which is what the file's numbers were generated with. */
const PROTOTYPE_DEPOSIT_PCT = 20;
const PROTOTYPE_BALANCE_DAYS = 2;

const emptyRow = (kind: PricingRuleRow['kind']): PricingRuleRow => ({
  kind,
  fromDate: null,
  toDate: null,
  minPax: null,
  childAgeFrom: null,
  childAgeTo: null,
  pct: null,
  amountMinor: null,
  vehicleCapacity: null,
});

/** The editor's object, as the rows the database would hold. */
function rulesAsRows(pricing: PrototypePricing): PricingRuleRow[] {
  const rows: PricingRuleRow[] = [];

  if (pricing.child?.on) {
    rows.push({
      ...emptyRow('child'),
      childAgeFrom: pricing.child.from ?? null,
      childAgeTo: pricing.child.to ?? null,
      pct: pricing.child.pct ?? null,
    });
  }

  if (pricing.single?.on) {
    rows.push({ ...emptyRow('single_room'), amountMinor: minor(pricing.single.usd ?? 0) });
  }

  for (const season of pricing.seasons ?? []) {
    rows.push({
      ...emptyRow('season'),
      fromDate: season.from,
      toDate: season.to ?? null,
      pct: season.pct,
    });
  }

  for (const tier of pricing.tiers ?? []) {
    rows.push({ ...emptyRow('group_tier'), minPax: tier.min, pct: tier.pct });
  }

  if (pricing.vehicle?.on) {
    rows.push({
      ...emptyRow('vehicle'),
      amountMinor: minor(pricing.vehicle.usd ?? 0),
      vehicleCapacity: pricing.vehicle.cap ?? null,
    });
  }

  return rows;
}

/**
 * The seed's 116 add-ons, in our vocabulary.
 *
 * `kind: 'choice'` is the prototype's way of saying a group is one-of. Our schema records the
 * group but not yet the one-of, because the picker that needs it is `TP-6`'s; until then the
 * exclusivity is read from here, which is the prototype's own data.
 */
const ADDON_UNIT: Record<string, AddonUnit> = {
  person: 'per_person',
  booking: 'per_group',
  day: 'per_day',
  night: 'per_night',
  personday: 'per_person_per_day',
  personnight: 'per_person_per_night',
};

interface PrototypeAddon {
  id: string;
  kind: string;
  group?: string;
  unit: string;
  price: number;
  cost?: number;
}

const seed = JSON.parse(readFileSync(join(REPO, 'seed', 'seed-db.json'), 'utf8')) as {
  addons: PrototypeAddon[];
};

const CATALOGUE: AddonPrice[] = seed.addons.map((addon) => {
  const unit = ADDON_UNIT[addon.unit];
  if (!unit) throw new Error(`the seed has an add-on unit this engine does not price: ${addon.unit}`);

  return {
    code: addon.id,
    priceMinor: minor(addon.price),
    costMinor: minor(addon.cost ?? 0),
    unit,
    exclusiveGroup: addon.kind === 'choice' && addon.group ? addon.group : null,
  };
});

describe('the engine reproduces the prototype', () => {
  it('reads every row of the golden file', () => {
    expect(golden.rows).toHaveLength(golden.cases);
    expect(golden.cases).toBe(40);
  });

  it('prices every add-on unit the seed uses', () => {
    expect(CATALOGUE).toHaveLength(116);
  });

  describe.each(golden.rows.map((row) => [row.name, row] as const))('%s', (_name, row) => {
    const { programme, travellers, addons, days } = row.given;
    const expected = row.expect as Record<string, number> & { perVehicle: boolean };

    const pricing = pricingRulesOf(rulesAsRows(programme.pricing), programme.type);

    const result = quote(
      {
        adults: travellers.adults,
        children: travellers.children ?? 0,
        infants: travellers.infants ?? 0,
        singleRooms: travellers.singles ?? 0,
      },
      {
        listPriceMinor: minor(programme.listUsd),
        pricing,
        dealOffPct: travellers.off ?? 0,
      },
      travellers.date ?? null,
    );

    const extras = addonQuote(
      addons.map((pick) => ({ code: pick.id, ...(pick.qty === undefined ? {} : { qty: pick.qty }) })),
      CATALOGUE,
      result.pax,
      // `{ days, nights }` since PR #46's review: `addonQuote` used one number for day units and
      // night units alike, billing every night-priced extra one night more than the trip has.
      // This file passed a bare number and **nothing caught it** — `tsconfig.json` excludes
      // `test`, so no spec here is typechecked and the wrong argument only failed at run time.
      { days, nights: Math.max(days - 1, 0) },
    );

    const totalMinor = result.totalMinor + extras.totalMinor;
    const due = amountsDue(
      totalMinor,
      programme.pricing.depositPct ?? PROTOTYPE_DEPOSIT_PCT,
      programme.pricing.balanceDays ?? PROTOTYPE_BALANCE_DAYS,
      travellers.date ?? null,
    );

    it('counts the same travellers', () => {
      expect(result.adults).toBe(expected['adults']);
      expect(result.children).toBe(expected['kids']);
      expect(result.infants).toBe(expected['infants']);
      expect(result.singleRooms).toBe(expected['singles']);
      expect(result.pax).toBe(expected['pax']);
    });

    it('charges one traveller the same', () => {
      expect(result.listPriceMinor).toBe(minor(expected['listUsd']!));
      expect(result.adultFullMinor).toBe(minor(expected['fullUnitUsd']!));
      expect(result.adultMinor).toBe(minor(expected['unitUsd']!));
      expect(result.childFullMinor).toBe(minor(expected['childFullUsd']!));
      expect(result.childMinor).toBe(minor(expected['childUnitUsd']!));
    });

    it('fires the same rules', () => {
      expect(result.seasonPct).toBe(expected['seasonPct']);
      expect(result.tierPct).toBe(expected['tierPct']);
      expect(result.perVehicle).toBe(expected.perVehicle);
      expect(result.vehicles).toBe(expected['vehicles']);
    });

    it('reaches the same trip price', () => {
      expect(result.tripMinor).toBe(minor(expected['tripUsd']!));
      expect(result.singleSupplementMinor).toBe(minor(expected['singleSupplementUsd']!));
      expect(result.beforeDiscountMinor).toBe(minor(expected['beforeDiscountUsd']!));
      expect(result.totalMinor).toBe(minor(expected['quoteTotalUsd']!));
    });

    it('prices the same add-ons', () => {
      expect(extras.totalMinor).toBe(minor(expected['addonsUsd']!));
      expect(extras.lines).toHaveLength(expected['addonLines']!);
    });

    it('asks for the same money', () => {
      expect(totalMinor).toBe(minor(expected['totalUsd']!));
      expect(due.depositMinor).toBe(minor(expected['depositUsd']!));
      expect(due.balanceMinor).toBe(minor(expected['balanceUsd']!));
    });
  });
});
