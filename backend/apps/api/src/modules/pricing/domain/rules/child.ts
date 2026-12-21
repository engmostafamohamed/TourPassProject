import { pctOf } from '../money.js';
import type { PricingRule, PricingRuleRow } from './rule.js';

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
 *
 * **It was declared twice until `TP-98`** — here, exported and documented, and again as a private
 * const in `pricing-rules.ts`, which never imported this one. They agreed at 70 and nothing made
 * them go on agreeing.
 */
export const DEFAULT_CHILD_PCT = 70;

/** The prototype's age range for a child, for a row that names a child rule but not its ages. */
export const DEFAULT_CHILD_AGE_FROM = 2;
export const DEFAULT_CHILD_AGE_TO = 11;

export interface ChildRule {
  /** Inclusive, in years. Younger than this is an infant and travels free. */
  ageFrom: number;
  ageTo: number;
  /** Share of the adult price, 0–100. */
  pct: number;
}

/**
 * Reads the child rule off a programme's rows.
 *
 * **The first row wins.** A programme with two child rules is a mistake in its setup, and picking
 * the cheaper or the dearer of them would hide it.
 */
export const childRule: PricingRule<ChildRule | null> = {
  kind: 'child',

  read(rows: readonly PricingRuleRow[]): ChildRule | null {
    const row = rows[0];
    if (!row) return null;

    return {
      ageFrom: row.childAgeFrom ?? DEFAULT_CHILD_AGE_FROM,
      ageTo: row.childAgeTo ?? DEFAULT_CHILD_AGE_TO,
      // A share outside 0–100 is a typo in the admin, not an instruction to pay a child more
      // than an adult or to pay them back.
      pct: Math.min(100, Math.max(0, row.pct ?? DEFAULT_CHILD_PCT)),
    };
  },
};

/**
 * How many of the children asked for are actually charged and seated.
 *
 * **Without a child rule, none of them are.** The prototype zeroes the count, so the children pay
 * nothing and do not count towards a group tier. They still take a seat — that is `D48`, and
 * `seatsFor` in the booking module is what counts it; this function answers only who is charged.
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
