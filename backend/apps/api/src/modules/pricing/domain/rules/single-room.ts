import type { PricingRule, PricingRuleRow, ProgrammeContext } from './rule.js';

/**
 * A room to yourself costs extra, because the price assumes two sharing.
 *
 * A flat amount, not a percentage: it is the hotel's difference between a double and a single,
 * and it does not move with the season or the deal. It is added after every discount.
 */

export interface SingleRoomRule {
  /** The supplement for one room, in minor units. */
  amountMinor: number;
}

/**
 * Reads the single-room rule off a programme's rows, or null.
 *
 * **A day trip has no night, so there is no room to have to yourself.** The rule is dropped here
 * rather than ignored later, so the quote cannot report a supplement it did not charge — which is
 * also the one place a rule needs to know what kind of programme it is being read for.
 */
export const singleRoomRule: PricingRule<SingleRoomRule | null> = {
  kind: 'single_room',

  read(rows: readonly PricingRuleRow[], context: ProgrammeContext): SingleRoomRule | null {
    const row = rows[0];
    if (!row || context.programmeType === 'day') return null;

    return { amountMinor: Math.max(0, row.amountMinor ?? 0) };
  },
};

/**
 * How many single rooms are charged.
 *
 * **Never more than there are adults.** Three rooms for two adults is a mistake in the form, and
 * the prototype clamps rather than charging for it — the generous reading, and the right one:
 * the company would rather undercharge than bill for a room nobody sleeps in.
 *
 * A programme with no single-room rule charges none at all, whatever the form asked for.
 */
export function singleRoomsFor(asked: number, adults: number, rule: SingleRoomRule | null): number {
  if (!rule) return 0;
  return Math.min(Math.max(asked, 0), adults);
}

/** No rounding: a stored amount times a whole number of rooms is already exact. */
export function singleSupplementOf(rooms: number, rule: SingleRoomRule | null): number {
  return rule ? rooms * rule.amountMinor : 0;
}
