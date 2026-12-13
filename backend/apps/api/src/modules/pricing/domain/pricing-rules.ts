import type { ChildRule } from './rules/child.js';
import type { GroupTier } from './rules/group-tier.js';
import type { Season } from './rules/season.js';
import type { SingleRoomRule } from './rules/single-room.js';
import type { VehicleRule } from './rules/vehicle.js';

/**
 * Turns the `pricing_rules` rows of one programme into the rule set a quote is computed from.
 *
 * One table holds five different rules, so every column is nullable and most are null on any
 * given row. This is the one place that reads them, which is why the defaults and the discarding
 * live here and not in five rules that each have to guess what a half-filled row meant.
 *
 * A rule the editor saved with no effect — a season of 0%, a tier for one traveller — is dropped
 * rather than applied as a no-op, because the quote reports which rules fired and a 0% season in
 * that list is a question the traveller should not have to ask.
 */

export type PricingRuleKind = 'season' | 'group_tier' | 'child' | 'single_room' | 'vehicle';

/** A `PricingRule` row with its numbers already read out of Prisma's `Decimal`. */
export interface PricingRuleRow {
  kind: PricingRuleKind;
  /** `2026-12-20`: a season runs over calendar days, not instants (D12). */
  fromDate: string | null;
  toDate: string | null;
  minPax: number | null;
  childAgeFrom: number | null;
  childAgeTo: number | null;
  pct: number | null;
  amountMinor: number | null;
  vehicleCapacity: number | null;
}

export interface ProgrammePricing {
  child: ChildRule | null;
  single: SingleRoomRule | null;
  /** Ordered by start date, so "the first season a date falls inside" is the same every time. */
  seasons: Season[];
  /** Ordered by head count, so the last one reached is the largest group. */
  tiers: GroupTier[];
  vehicle: VehicleRule | null;
}

/** The prototype's own fallbacks, for a row that names a rule but not all of its numbers. */
const DEFAULT_CHILD_AGE_FROM = 2;
const DEFAULT_CHILD_AGE_TO = 11;
const DEFAULT_CHILD_PCT = 70;
const DEFAULT_VEHICLE_CAPACITY = 4;

/** The smallest group a tier may be written for: "from 1 traveller up" is just a lower price. */
const SMALLEST_TIER = 2;

export const NO_PRICING: ProgrammePricing = {
  child: null,
  single: null,
  seasons: [],
  tiers: [],
  vehicle: null,
};

export function pricingRulesOf(rows: readonly PricingRuleRow[], programmeType: string): ProgrammePricing {
  const first = (kind: PricingRuleKind): PricingRuleRow | undefined => rows.find((row) => row.kind === kind);

  const child = first('child');
  const single = first('single_room');
  const vehicle = first('vehicle');

  return {
    child: child
      ? {
          ageFrom: child.childAgeFrom ?? DEFAULT_CHILD_AGE_FROM,
          ageTo: child.childAgeTo ?? DEFAULT_CHILD_AGE_TO,
          pct: Math.min(100, Math.max(0, child.pct ?? DEFAULT_CHILD_PCT)),
        }
      : null,

    // A day trip has no night, so there is no room to have to yourself. The rule is dropped here
    // rather than ignored later, so the quote cannot report a supplement it did not charge.
    single: single && programmeType !== 'day' ? { amountMinor: Math.max(0, single.amountMinor ?? 0) } : null,

    seasons: rows
      .filter((row) => row.kind === 'season' && row.fromDate !== null && (row.pct ?? 0) !== 0)
      .map((row) => ({
        from: row.fromDate as string,
        // A season with no end is one day long, which is how a single blackout date is written.
        to: row.toDate ?? (row.fromDate as string),
        pct: row.pct as number,
      }))
      .sort((a, b) => (a.from < b.from ? -1 : 1)),

    tiers: rows
      .filter((row) => row.kind === 'group_tier' && (row.minPax ?? 0) >= SMALLEST_TIER && (row.pct ?? 0) > 0)
      .map((row) => ({ minPax: row.minPax as number, pct: row.pct as number }))
      .sort((a, b) => a.minPax - b.minPax),

    // No price check: a vehicle rule of $0 still prices the trip by the car, and a free car is
    // a configuration mistake the quote should show rather than quietly price by the seat.
    vehicle: vehicle
      ? {
          priceMinor: Math.max(0, vehicle.amountMinor ?? 0),
          capacity: Math.max(1, vehicle.vehicleCapacity ?? DEFAULT_VEHICLE_CAPACITY),
        }
      : null,
  };
}
