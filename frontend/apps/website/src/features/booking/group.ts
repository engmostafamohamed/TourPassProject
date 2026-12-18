/**
 * The group a booking is for, as the form holds it.
 *
 * A plain module, imported by both the route and the step: neither of the two things here is a
 * component, and putting them beside the client component would make the server render import a
 * `'use client'` file to call two functions.
 */

/** The part of an add-on this module needs. The feature's own type carries the rest. */
interface Pickable {
  code: string;
  selectedByDefault: boolean;
  locked: boolean;
}

/**
 * What the form opens with picked.
 *
 * A locked add-on is part of the trip, so it is picked whether or not it is also marked default:
 * leaving it out would quote a price the booking will not charge. Used by the route, to ask for
 * the first quote, and by the flow, to set its own opening state — the two must agree, or the
 * price on the first paint is not the price the form is showing.
 */
export function lockedAndDefault(addons: readonly Pickable[]): string[] {
  return addons.filter((addon) => addon.locked || addon.selectedByDefault).map((addon) => addon.code);
}

export interface Group {
  adults: number;
  children: number;
  infants: number;
  singleRooms: number;
}

/**
 * How many seats a group takes.
 *
 * Adults and children, never infants — a baby travels on a lap. Children are counted even on a
 * programme that charges nothing for them: the quote zeroes a child with no child rule (`D43`),
 * but an unpaid child still sits somewhere, and a booking that reserved no seat for them would
 * put a family on a coach with nowhere to put half of it. It is also what the prototype's own
 * seat check does — `submitDate` tests `s.pax`, which counts the children as entered.
 */
export function seatsFor(group: Group): number {
  return group.adults + group.children;
}

/**
 * The group the form opens on: two adults, as the prototype does (`pax: 2`).
 *
 * Raised to the trip's own minimum where that is higher, so a visitor is not greeted by "this
 * trip needs at least four travellers" before they have touched anything, and held to the
 * maximum for the same reason.
 */
export function openingGroup(limits: { minPax: number; maxPax: number }): Group {
  const adults = Math.min(Math.max(2, limits.minPax), limits.maxPax);

  return { adults, children: 0, infants: 0, singleRooms: 0 };
}
