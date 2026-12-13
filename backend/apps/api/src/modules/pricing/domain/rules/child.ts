import { pctOf } from '../money.js';

/**
 * What a child pays, and whether a child counts at all.
 *
 * A child pays a share of the adult price for the same seat, so the rule is a percentage rather
 * than an amount: it follows the price through the season, the group tier and the deal.
 */

/**
 * The share a child pays when the programme names none — `pxNum(ch.pct, 70)` in the prototype.
 *
 * It is used even on a programme with no child rule at all, because the quote still reports what
 * a child *would* pay. Nobody is charged it there: `payingChildren` returns 0.
 */
export const DEFAULT_CHILD_PCT = 70;

export interface ChildRule {
  /** Inclusive, in years. Younger than this is an infant and travels free. */
  ageFrom: number;
  ageTo: number;
  /** Share of the adult price, 0–100. */
  pct: number;
}

/**
 * How many of the children asked for are actually charged and seated.
 *
 * **Without a child rule, none of them are.** The prototype zeroes the count, so the children
 * pay nothing, take no seat and do not count towards a group tier — a family of two adults and
 * two children books two seats, on a coach that does not know the children are aboard. None of
 * the twelve seeded programmes configures a child rule, so today that is all of them.
 *
 * Ported exactly, because D17 makes the golden file the reference and an engine that improves on
 * its reference cannot be checked against it. The fix is a publish checklist that refuses a
 * programme with no child rule (D43 ruling 3, `TP-11`), not a different number here.
 */
export function payingChildren(children: number, rule: ChildRule | null): number {
  return rule ? Math.max(children, 0) : 0;
}

/** What one child pays, from what one adult pays for the same seat. */
export function childPriceOf(adultPriceMinor: number, rule: ChildRule | null): number {
  return pctOf(adultPriceMinor, rule?.pct ?? DEFAULT_CHILD_PCT);
}
