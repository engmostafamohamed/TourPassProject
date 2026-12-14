import { wholeUnits } from './money.js';
import { childPriceOf, payingChildren } from './rules/child.js';
import { discounted } from './rules/deal.js';
import { tierFor } from './rules/group-tier.js';
import { seasonFor } from './rules/season.js';
import { singleRoomsFor, singleSupplementOf } from './rules/single-room.js';
import { vehicleListPriceOf, vehiclePriceOf, vehiclesFor } from './rules/vehicle.js';
import type { ProgrammePricing } from './pricing-rules.js';

/**
 * What a trip costs, before add-ons.
 *
 * This replaces `pxQuote` in the prototype, and it must reproduce it exactly: every row of
 * `test/golden/prototype-quotes.json` is a question the prototype's own code answered, and when
 * the two disagree this file is wrong (D17).
 *
 * **The order is the rule.** Each step takes the price the step before it produced:
 *
 *   1. the list price — the departure's own, or the programme's
 *   2. the season raises or lowers it
 *   3. the group tier discounts that
 *   4. the deal discounts that
 *   5. the child percentage is a share of the result
 *   6. the single-room supplement is added after every discount, because it is a cost and not
 *      a price
 *
 * Written as one function on purpose. Five rules applied in a fixed order read as six lines of
 * arithmetic; as a chain of strategies they read as a framework, and the order — the only part
 * that is hard to get right — stops being visible anywhere.
 */

export interface Travellers {
  adults: number;
  /** Children in the programme's child age range. Counted only if it has a child rule. */
  children: number;
  /** Carried free and never part of `pax`. */
  infants: number;
  /** Rooms asked for by travellers who are not sharing. */
  singleRooms: number;
}

export interface QuoteBasis {
  /** The departure's price override where it has one, else the programme's base price. */
  listPriceMinor: number;
  pricing: ProgrammePricing;
  /** The live deal's percentage, or 0. Whether a deal is live is the promotions module's call. */
  dealOffPct: number;
}

export interface Quote {
  adults: number;
  /** The children actually charged, which is 0 on a programme with no child rule (D43). */
  children: number;
  infants: number;
  singleRooms: number;
  /** Heads that take a seat: adults plus charged children. Infants are not among them. */
  pax: number;

  /** The rack rate for one adult, before any rule touched it. */
  listPriceMinor: number;
  /** One adult after the season and the group tier, before the deal. The "was" price. */
  adultFullMinor: number;
  /** One adult, every rule applied. On a trip sold by the vehicle, the cost per head. */
  adultMinor: number;
  childFullMinor: number;
  childMinor: number;

  seasonPct: number;
  tierPct: number;
  dealOffPct: number;
  /** True when the trip is sold by the vehicle, so `adultMinor` is a share and not a price. */
  perVehicle: boolean;
  vehicles: number;

  /** The seats, or the vehicles. */
  tripMinor: number;
  singleSupplementMinor: number;
  /** The same booking at the rack rate, so a page can show what the discounts saved. */
  beforeDiscountMinor: number;
  /** The trip and the rooms. Add-ons are added by whoever asked for them. */
  totalMinor: number;
}

export function quote(
  travellers: Travellers,
  basis: QuoteBasis,
  /** The departure day, `2027-03-06`, or null when the visitor has not chosen one. */
  date: string | null,
): Quote {
  const { listPriceMinor, pricing, dealOffPct } = basis;

  const adults = Math.max(travellers.adults, 0);
  const infants = Math.max(travellers.infants, 0);
  const children = payingChildren(travellers.children, pricing.child);
  const pax = adults + children;

  const season = seasonFor(pricing.seasons, date);
  const seasonPct = season?.pct ?? 0;
  const tier = tierFor(pricing.tiers, pax);
  const tierPct = tier?.pct ?? 0;

  // Deliberately not rounded. The prototype rounds this twice from the unrounded value — once
  // for the full price and once for the discounted one — and rounding here first answers a
  // dollar less on prices that land on a half cent.
  const baseMinor = ((listPriceMinor * (100 + seasonPct)) / 100) * ((100 - tierPct) / 100);

  const adultFullMinor = wholeUnits(baseMinor);
  const adultAfterDealMinor = discounted(baseMinor, dealOffPct);
  const childFullMinor = childPriceOf(adultFullMinor, pricing.child);
  const childMinor = childPriceOf(adultAfterDealMinor, pricing.child);

  const perVehicle = pricing.vehicle !== null;
  const vehicles = vehiclesFor(pax, pricing.vehicle);

  const tripMinor = perVehicle
    ? vehiclePriceOf(vehicles, pricing.vehicle, seasonPct, dealOffPct)
    : adults * adultAfterDealMinor + children * childMinor;

  const tripListMinor = perVehicle
    ? vehicleListPriceOf(vehicles, pricing.vehicle)
    : adults * wholeUnits(listPriceMinor) + children * childPriceOf(listPriceMinor, pricing.child);

  const singleRooms = singleRoomsFor(travellers.singleRooms, adults, pricing.single);
  const singleSupplementMinor = singleSupplementOf(singleRooms, pricing.single);

  return {
    adults,
    children,
    infants,
    singleRooms,
    pax,

    listPriceMinor: wholeUnits(listPriceMinor),
    adultFullMinor,
    // On a trip sold by the car there is no price for one adult, so the page is shown the cost
    // per head instead. `pax` can be 0 — a quote for nobody — and a division by it cannot.
    adultMinor: perVehicle ? wholeUnits(tripMinor / Math.max(pax, 1)) : adultAfterDealMinor,
    childFullMinor,
    childMinor,

    seasonPct,
    tierPct,
    dealOffPct,
    perVehicle,
    vehicles,

    tripMinor,
    singleSupplementMinor,
    beforeDiscountMinor: tripListMinor + singleSupplementMinor,
    totalMinor: tripMinor + singleSupplementMinor,
  };
}
