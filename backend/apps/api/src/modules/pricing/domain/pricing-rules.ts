import { childRule, type ChildRule } from './rules/child.js';
import { groupTierRule, type GroupTier } from './rules/group-tier.js';
import { seasonRule, type Season } from './rules/season.js';
import { singleRoomRule, type SingleRoomRule } from './rules/single-room.js';
import { vehicleRule, type VehicleRule } from './rules/vehicle.js';
import type { PricingRule, PricingRuleRow, ProgrammeContext } from './rules/rule.js';

/**
 * Turns the `pricing_rules` rows of one programme into the rule set a quote is computed from.
 *
 * **This file is the list of rules and nothing else** (`TP-98`). Each rule reads its own rows,
 * declares its own defaults and clamps, and puts its own in order; what is left here is naming
 * the five of them and handing each one the rows of its kind. Before `TP-98` all of it lived in
 * this one function, which is why `group-tier.ts` had to document a sort that happened in
 * another file and why `DEFAULT_CHILD_PCT` was declared twice.
 *
 * `rule.ts` holds the vocabulary — the kinds, the row shape and the interface — and explains why
 * the interface is the parse layer rather than the arithmetic.
 */

export type { PricingRuleKind, PricingRuleRow } from './rules/rule.js';

export interface ProgrammePricing {
  child: ChildRule | null;
  single: SingleRoomRule | null;
  /** Ordered by start date, so "the first season a date falls inside" is the same every time. */
  seasons: Season[];
  /** Ordered by head count, so the last one reached is the largest group. */
  tiers: GroupTier[];
  vehicle: VehicleRule | null;
}

export const NO_PRICING: ProgrammePricing = {
  child: null,
  single: null,
  seasons: [],
  tiers: [],
  vehicle: null,
};

/**
 * Every rule that is stored as a `pricing_rules` row, in the order `ProgrammePricing` names them.
 *
 * `pricing-rules.spec.ts` asserts this covers each kind the database has exactly once, so a sixth
 * kind added to `pricing.prisma` without a rule to read it fails a test instead of being silently
 * ignored — the same guard `worker.module.spec.ts` puts on a queue with no handler.
 */
export const PRICING_RULES: readonly PricingRule<unknown>[] = [
  childRule,
  singleRoomRule,
  seasonRule,
  groupTierRule,
  vehicleRule,
];

export function pricingRulesOf(rows: readonly PricingRuleRow[], programmeType: string): ProgrammePricing {
  const context: ProgrammeContext = { programmeType };

  const read = <T>(rule: PricingRule<T>): T =>
    rule.read(
      rows.filter((row) => row.kind === rule.kind),
      context,
    );

  return {
    child: read(childRule),
    single: read(singleRoomRule),
    seasons: read(seasonRule),
    tiers: read(groupTierRule),
    vehicle: read(vehicleRule),
  };
}
