import { pctOf } from '../money.js';

/**
 * A deal takes a percentage off, after the season and the group tier have both had their turn.
 *
 * Whether a deal is running at all is the promotions module's question — it owns the `deals`
 * table and the countdown. By the time a price reaches here the answer is one number.
 */

/** The price after a deal's percentage is taken off. An offer of 0 changes nothing. */
export function discounted(amountMinor: number, offPct: number): number {
  return pctOf(amountMinor, 100 - offPct);
}
