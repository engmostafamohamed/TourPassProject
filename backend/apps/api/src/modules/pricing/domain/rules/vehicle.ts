import { wholeUnits } from '../money.js';

/**
 * Some trips are sold by the car, not by the seat: one price for the vehicle and its driver,
 * however many people are in it.
 *
 * It replaces the per-traveller price entirely — a quote charges one way or the other, never
 * both — and it is the only rule that can make a quote go up when a group gets bigger, because
 * the fifth traveller needs a second car.
 */

export interface VehicleRule {
  /** One vehicle for the whole trip, in minor units. */
  priceMinor: number;
  /** Travellers one vehicle carries. */
  capacity: number;
}

/** How many vehicles a group needs. A part-full vehicle is paid for whole. */
export function vehiclesFor(pax: number, rule: VehicleRule | null): number {
  if (!rule) return 0;
  // At least one, even for a group of none: a quote for an empty car is still a car.
  return Math.max(1, Math.ceil(pax / rule.capacity));
}

/**
 * What the vehicles cost, with the season and any deal applied.
 *
 * **The group tier does not apply here**, and that is deliberate rather than an omission. A
 * group discount is a reward for filling seats; a bigger group does not fill a car, it hires
 * another one. Discounting per car by head count would give the discount twice.
 */
export function vehiclePriceOf(
  vehicles: number,
  rule: VehicleRule | null,
  seasonPct: number,
  dealOffPct: number,
): number {
  if (!rule) return 0;
  // One rounding at the end, over the whole expression, exactly where the prototype rounds.
  return wholeUnits(((vehicles * rule.priceMinor * (100 + seasonPct)) / 100) * ((100 - dealOffPct) / 100));
}

/** The rack rate for the vehicles: what they cost before a season or a deal touched them. */
export function vehicleListPriceOf(vehicles: number, rule: VehicleRule | null): number {
  if (!rule) return 0;
  return wholeUnits(vehicles * rule.priceMinor);
}
