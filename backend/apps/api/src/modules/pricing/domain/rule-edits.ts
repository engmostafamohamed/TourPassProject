import { fieldProblem, type FieldProblem } from '@tourpass/shared';

import { DEFAULT_CHILD_AGE_FROM, DEFAULT_CHILD_AGE_TO, DEFAULT_CHILD_PCT } from './rules/child.js';
import { SMALLEST_TIER } from './rules/group-tier.js';
import type { PricingRuleRow } from './rules/rule.js';
import { DEFAULT_VEHICLE_CAPACITY } from './rules/vehicle.js';

/**
 * The five pricing rules as the admin form holds them, and the mapping to and from the rows.
 *
 * ## One mapping, used by the preview and by the save
 *
 * `UC-S05` criterion 1 asks for a quote preview *before* saving, so the preview has to price a
 * rule set that is not in the database. `pricingRulesOf` already takes rows rather than a
 * programme, so the only thing missing was a way to turn a form into rows — `rulesFrom`. Both the
 * preview and the save go through it, which is what makes the figure a planner is shown and the
 * figure the next visitor is charged the same figure by construction rather than by agreement.
 *
 * ## The form's shape is the prototype's, with our units
 *
 * The groups, their order and the fields in each come from `design/tourpass-admin.html`'s pricing
 * tab (`px-child` through `px-veh`, lines 1463–1467) and `pxPricing` in `design/tp-store.js`. The
 * amounts are **minor units with a currency** rather than the prototype's dollars (`CLAUDE.md`),
 * and the toggles stay toggles: a rule that is switched off keeps its numbers, so switching it
 * back on does not mean typing them again.
 *
 * ## A switched-off rule stores no row
 *
 * `rulesFrom` emits nothing for a rule whose switch is off, and nothing for a season or a tier
 * that would have no effect. `pricing_rules` is read on every quote, so a row that cannot change
 * a price is a row every quote reads for nothing — and `pricingRulesOf` would drop it anyway,
 * which would make the form and the engine disagree about what is stored.
 */

export interface ChildEdits {
  on: boolean;
  /** The youngest age that is charged as a child. Below it a traveller is an infant. */
  ageFrom: number;
  ageTo: number;
  /** What share of the adult price a child pays, 1–100. */
  pct: number;
}

export interface SingleRoomEdits {
  on: boolean;
  /** The supplement for a room to yourself, in minor units. */
  amountMinor: number;
}

export interface SeasonEdits {
  /** `2027-07-01`. A season runs over calendar days, not instants (`D12`). */
  from: string;
  /** The last day, or null for a season that is one day long. */
  to: string | null;
  /**
   * What it does to the price, as a percentage.
   *
   * **It may be negative**, and the prototype allows −90 to 300: a quiet-season discount is a
   * season as much as a peak-season surcharge, and the rule multiplies by `1 + pct/100` either
   * way. Zero is refused, because a season that changes nothing is a row nobody meant to add.
   */
  pct: number;
}

export interface TierEdits {
  /** The rule applies from this many travellers up. */
  minPax: number;
  /** How much comes off, 1–90 per cent. */
  pct: number;
}

export interface VehicleEdits {
  on: boolean;
  /** What one vehicle costs, in minor units. */
  amountMinor: number;
  /** How many travellers one vehicle seats. */
  capacity: number;
}

/** Everything the pricing tab holds, every time. A form and not a patch (`D65`). */
export interface PricingEdits {
  child: ChildEdits;
  single: SingleRoomEdits;
  seasons: SeasonEdits[];
  tiers: TierEdits[];
  vehicle: VehicleEdits;
}

/** The bounds the prototype's own `peErrors` holds each field to. */
export const SEASON_PCT = { min: -90, max: 300 } as const;
export const TIER_PCT = { min: 1, max: 90 } as const;
export const CHILD_PCT = { min: 1, max: 100 } as const;
export const MAX_SEASONS = 24;
export const MAX_TIERS = 12;
export const MAX_CHILD_AGE = 17;

/** What a programme with nothing configured looks like, which is all twelve seeded ones. */
export const NO_PRICING_EDITS: PricingEdits = {
  child: { on: false, ageFrom: DEFAULT_CHILD_AGE_FROM, ageTo: DEFAULT_CHILD_AGE_TO, pct: DEFAULT_CHILD_PCT },
  single: { on: false, amountMinor: 0 },
  seasons: [],
  tiers: [],
  vehicle: { on: false, amountMinor: 0, capacity: DEFAULT_VEHICLE_CAPACITY },
};

const BLANK: Omit<PricingRuleRow, 'kind'> = {
  fromDate: null,
  toDate: null,
  minPax: null,
  childAgeFrom: null,
  childAgeTo: null,
  pct: null,
  amountMinor: null,
  vehicleCapacity: null,
};

/**
 * The form as `pricing_rules` rows — what the save writes and what the preview prices.
 *
 * Seasons keep the order they were typed in; `seasonRule` sorts them by start date when it reads
 * them back, so which one a date falls inside does not depend on the form.
 */
export function rulesFrom(edits: PricingEdits): PricingRuleRow[] {
  const rows: PricingRuleRow[] = [];

  if (edits.child.on) {
    rows.push({
      ...BLANK,
      kind: 'child',
      childAgeFrom: edits.child.ageFrom,
      childAgeTo: edits.child.ageTo,
      pct: edits.child.pct,
    });
  }

  if (edits.single.on) {
    rows.push({ ...BLANK, kind: 'single_room', amountMinor: edits.single.amountMinor });
  }

  for (const season of edits.seasons) {
    rows.push({ ...BLANK, kind: 'season', fromDate: season.from, toDate: season.to, pct: season.pct });
  }

  for (const tier of edits.tiers) {
    rows.push({ ...BLANK, kind: 'group_tier', minPax: tier.minPax, pct: tier.pct });
  }

  if (edits.vehicle.on) {
    rows.push({
      ...BLANK,
      kind: 'vehicle',
      amountMinor: edits.vehicle.amountMinor,
      vehicleCapacity: edits.vehicle.capacity,
    });
  }

  return rows;
}

/**
 * The rows as the form holds them, so a planner reopens exactly what they saved.
 *
 * It reads the rows directly rather than going through `pricingRulesOf`, and the difference
 * matters: that function applies defaults and drops what cannot take effect, so a form filled
 * from it would quietly show numbers nobody typed. `rule-edits.spec.ts` asserts the round trip,
 * because a form that cannot reopen its own save is the defect this layer exists to prevent.
 *
 * A programme with no row of a kind gets that kind switched off with its defaults in the fields,
 * which is what the switch is for: turning the child price on should not start from blank.
 */
export function editsFrom(rows: readonly PricingRuleRow[]): PricingEdits {
  const first = (kind: PricingRuleRow['kind']): PricingRuleRow | undefined =>
    rows.find((row) => row.kind === kind);

  const child = first('child');
  const single = first('single_room');
  const vehicle = first('vehicle');

  return {
    child: child
      ? {
          on: true,
          ageFrom: child.childAgeFrom ?? DEFAULT_CHILD_AGE_FROM,
          ageTo: child.childAgeTo ?? DEFAULT_CHILD_AGE_TO,
          pct: child.pct ?? DEFAULT_CHILD_PCT,
        }
      : { ...NO_PRICING_EDITS.child },
    single: single ? { on: true, amountMinor: single.amountMinor ?? 0 } : { ...NO_PRICING_EDITS.single },
    seasons: rows
      .filter((row) => row.kind === 'season')
      .map((row) => ({ from: row.fromDate ?? '', to: row.toDate, pct: row.pct ?? 0 })),
    tiers: rows
      .filter((row) => row.kind === 'group_tier')
      .map((row) => ({ minPax: row.minPax ?? SMALLEST_TIER, pct: row.pct ?? 0 })),
    vehicle: vehicle
      ? {
          on: true,
          amountMinor: vehicle.amountMinor ?? 0,
          capacity: vehicle.vehicleCapacity ?? DEFAULT_VEHICLE_CAPACITY,
        }
      : { ...NO_PRICING_EDITS.vehicle },
  };
}

/**
 * Why a rule set cannot be stored, or null — the five checks `peErrors` makes
 * (`design/tourpass-admin.html:17033-17037`), ported with our field names.
 *
 * A switched-off rule is not checked at all, which is the prototype's own behaviour and the
 * reason the switch keeps its numbers: a supplement of 0 on a rule nobody is using is not a
 * mistake somebody has to correct before they can save the season they came for.
 */
export function pricingEditsProblem(edits: PricingEdits): { fields: FieldProblem[] } | null {
  if (edits.child.on) {
    if (!whole(edits.child.pct, CHILD_PCT.min, CHILD_PCT.max)) {
      return fieldProblem(
        'child.pct',
        'out_of_range',
        'A child pays between 1 and 100 per cent of the adult price.',
      );
    }

    if (
      !whole(edits.child.ageFrom, 0, MAX_CHILD_AGE) ||
      !whole(edits.child.ageTo, 0, MAX_CHILD_AGE) ||
      edits.child.ageTo < edits.child.ageFrom
    ) {
      return fieldProblem(
        'child.ageTo',
        'bad_range',
        `Ages run from 0 to ${String(MAX_CHILD_AGE)}, youngest first.`,
      );
    }
  }

  if (edits.single.on && !(edits.single.amountMinor > 0)) {
    return fieldProblem('single.amountMinor', 'required', 'Give the supplement for a room to yourself.');
  }

  // One rule, three fields. The prototype checks all of it as a single `pxErrSeason`
  // (`design/tourpass-admin.html:17034`) and so do we — but the *path* names the field that is
  // actually wrong, because a path is what a form looks a control up by (`D51`). Reporting
  // `pct` for a reversed date range sends a planner to stare at a percentage that is fine.
  const seasonFieldOf = (row: SeasonEdits): 'from' | 'to' | 'pct' | null => {
    if (!row.from) return 'from';
    if (row.to !== null && row.to < row.from) return 'to';
    if (!whole(row.pct, SEASON_PCT.min, SEASON_PCT.max) || row.pct === 0) return 'pct';

    return null;
  };

  const season = edits.seasons.findIndex((row) => seasonFieldOf(row) !== null);

  if (season > -1) {
    return fieldProblem(
      `seasons.${String(season)}.${seasonFieldOf(edits.seasons[season]!)!}`,
      'bad_season',
      `A season needs a start date, an end on or after it, and a change between ${String(SEASON_PCT.min)} and ${String(SEASON_PCT.max)} per cent that is not 0.`,
    );
  }

  const tier = edits.tiers.findIndex(
    (row) => !whole(row.minPax, SMALLEST_TIER, 200) || !whole(row.pct, TIER_PCT.min, TIER_PCT.max),
  );

  if (tier > -1) {
    return fieldProblem(
      `tiers.${String(tier)}.pct`,
      'bad_tier',
      `A tier starts at ${String(SMALLEST_TIER)} travellers or more and takes off between ${String(TIER_PCT.min)} and ${String(TIER_PCT.max)} per cent.`,
    );
  }

  // Two tiers from the same head count would make the discount depend on which was typed first —
  // the same refusal the refund steps carry (`D59`).
  const counts = edits.tiers.map((row) => row.minPax);
  const twice = counts.findIndex((value, at) => counts.indexOf(value) !== at);

  if (twice > -1) {
    return fieldProblem(
      `tiers.${String(twice)}.minPax`,
      'duplicate_tier',
      'Two tiers start at the same number of travellers.',
    );
  }

  if (edits.vehicle.on && !(edits.vehicle.amountMinor > 0 && whole(edits.vehicle.capacity, 1, 60))) {
    return fieldProblem(
      'vehicle.amountMinor',
      'required',
      'Give what one vehicle costs and how many it seats.',
    );
  }

  return null;
}

function whole(value: number, min: number, max: number): boolean {
  return Number.isInteger(value) && value >= min && value <= max;
}
