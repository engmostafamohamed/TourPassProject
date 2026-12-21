import type { PricingRule, PricingRuleRow } from './rule.js';

/**
 * The bigger the group, the cheaper the seat. A tier applies from its head count upwards.
 *
 * It discounts the list price after the season has moved it, and before any deal.
 */

export interface GroupTier {
  /** The tier applies from this many travellers up. */
  minPax: number;
  /** Taken off the price, always positive. */
  pct: number;
}

/** The smallest group a tier may be written for: "from 1 traveller up" is just a lower price. */
export const SMALLEST_TIER = 2;

/**
 * Reads a programme's tiers, **ordered by head count**, whatever order the rows arrive in.
 *
 * The order is this rule's own business, because `tierFor` takes the *last* tier a group reaches
 * — so "last" has to mean "largest group". A tier for one traveller is dropped, because that is
 * a lower list price and not a group discount, and so is a tier of 0% or less.
 */
export const groupTierRule: PricingRule<GroupTier[]> = {
  kind: 'group_tier',

  read(rows: readonly PricingRuleRow[]): GroupTier[] {
    return rows
      .filter((row) => (row.minPax ?? 0) >= SMALLEST_TIER && (row.pct ?? 0) > 0)
      .map((row) => ({ minPax: row.minPax as number, pct: row.pct as number }))
      .sort((a, b) => a.minPax - b.minPax);
  },
};

/**
 * The tier a group reaches, or null below the first one.
 *
 * **Tiers do not stack.** Eight travellers on a 4-for-5% and 8-for-10% programme get 10%, not
 * 5% and then 10% — the last tier they reach is the only one that fires. They arrive in head-count
 * order from `groupTierRule`, so "last" means "largest group" and nobody has to read this twice.
 */
export function tierFor(tiers: readonly GroupTier[], pax: number): GroupTier | null {
  return tiers.filter((tier) => pax >= tier.minPax).at(-1) ?? null;
}
