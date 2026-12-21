import { pctOf } from '../money.js';

/**
 * A deal takes a percentage off, after the season and the group tier have both had their turn.
 *
 * **The one rule in this folder with no `PricingRule` behind it, and that is not an omission.**
 * The other five are rows in `pricing_rules`, so each of them has a `read` that turns its own
 * half-filled rows into numbers. A deal is not: it is a row in the `deals` table, which the
 * promotions module owns along with the countdown and the question of whether one is running at
 * all. By the time a price reaches here the answer is a single percentage, so there is nothing to
 * parse and no kind to declare — `PricingRuleKind` has five members and this folder has six files.
 *
 * Giving it an empty `read` to make the folder look uniform would be the abstraction serving
 * itself, and would put a `deal` kind in the database vocabulary that the database does not have.
 */

/** The price after a deal's percentage is taken off. An offer of 0 changes nothing. */
export function discounted(amountMinor: number, offPct: number): number {
  return pctOf(amountMinor, 100 - offPct);
}
