/**
 * What the extras a traveller picked cost. This replaces `addonQuote` in the prototype.
 *
 * Add-ons are priced in six ways and the unit is the only thing that says which: by the
 * traveller, by the booking, by the day or night, or by the traveller per day or night. The
 * schema used to hold four of those and the seed folded the other two onto them, which dropped
 * the per-person factor from every hotel, cabin, camp and meal plan (D43 ruling 1).
 *
 * **It prices; it does not check availability.** An add-on sold for a particular night has a seat
 * count of its own, and refusing a pick is the booking transaction's job, not the quote's — the
 * quote is read on a page and the seats can be gone by the time anyone presses Confirm.
 */

export type AddonUnit =
  'per_person' | 'per_group' | 'per_day' | 'per_night' | 'per_person_per_day' | 'per_person_per_night';

export interface AddonPrice {
  code: string;
  priceMinor: number;
  costMinor: number;
  unit: AddonUnit;
  /**
   * Add-ons sharing an exclusive group are one-of: a vehicle upgrade replaces the included
   * sedan, it does not come with it. Which groups are exclusive is the catalogue's to record —
   * `TP-6` builds the picker that needs it — and this function is told.
   */
  exclusiveGroup: string | null;
}

/** How long the trip is. Both, because the units need different ones. */
export interface TripDuration {
  days: number;
  /** One fewer than `days` on a programme that runs overnight, and 0 on a day trip. */
  nights: number;
}

export interface AddonPick {
  code: string;
  /** Travellers it was taken for. A unit that is not per person ignores it. */
  qty?: number;
}

export interface AddonLine {
  code: string;
  unit: AddonUnit;
  /** Travellers charged for: 1 for anything not priced per person. */
  qty: number;
  /**
   * Days **or** nights charged for, whichever the unit is priced by, and 1 for a unit that is
   * priced by neither. The name is the prototype's (`line.days`); the value follows the unit.
   */
  days: number;
  totalMinor: number;
  costMinor: number;
}

export interface AddonQuote {
  lines: AddonLine[];
  totalMinor: number;
  /** What the add-ons cost TourPass. Never shown to a traveller. */
  costMinor: number;
}

const PER_PERSON: ReadonlySet<AddonUnit> = new Set([
  'per_person',
  'per_person_per_day',
  'per_person_per_night',
]);

/** Multiplied by the trip's **days**. */
const PER_DAY: ReadonlySet<AddonUnit> = new Set(['per_day', 'per_person_per_day']);

/**
 * Multiplied by the trip's **nights**, which is one fewer than its days.
 *
 * The prototype says so itself, in `compQty`:
 *
 * ```js
 * if (u === 'personnight') return pax * n;   // n = nights
 * if (u === 'night')       return n;
 * if (u === 'personday')   return pax * d;   // d = days
 * if (u === 'day')         return d;
 * ```
 *
 * Its *other* pricing path, `addonQuote`, handles only `day` and `personday` and multiplies a
 * night unit by nothing at all — a gap in the picker, not the intended rule, which is why
 * `compQty` is the one ported. Charging a hotel for the trip's days bills one night more than
 * the trip has: a 3-day, 2-night programme would charge three.
 */
const PER_NIGHT: ReadonlySet<AddonUnit> = new Set(['per_night', 'per_person_per_night']);

/**
 * Prices the picks, in the order they were picked.
 *
 * A pick naming an add-on that is not in the catalogue given is dropped in silence, as the
 * prototype drops one that is inactive or not sold on the programme. Whoever built that list
 * has already decided what may be offered; this is not the place to argue with it.
 *
 * No rounding: a stored price times a whole number of travellers and days is already exact in
 * minor units. The prototype rounds to the cent here and never to the dollar, so a cent-priced
 * add-on would survive a change of currency unharmed.
 */
export function addonQuote(
  picks: readonly AddonPick[],
  catalogue: readonly AddonPrice[],
  pax: number,
  duration: TripDuration,
): AddonQuote {
  const byCode = new Map(catalogue.map((addon) => [addon.code, addon]));
  const groupsTaken = new Set<string>();
  const lines: AddonLine[] = [];

  // A quote for nobody is still a quote for one of anything priced per person, and a trip is at
  // least a day long however the programme is written. Nights may legitimately be **zero** — a
  // day trip has none — and an add-on priced by the night on a day trip is then charged for one,
  // because the catalogue should not have offered it and charging nothing hides that.
  const heads = Math.max(pax, 1);
  const days = Math.max(duration.days, 1);
  const nights = Math.max(duration.nights, 1);

  for (const pick of picks) {
    const addon = byCode.get(pick.code);
    if (!addon) continue;

    if (addon.exclusiveGroup !== null) {
      if (groupsTaken.has(addon.exclusiveGroup)) continue;
      groupsTaken.add(addon.exclusiveGroup);
    }

    const perPerson = PER_PERSON.has(addon.unit);
    // Clamped to the group: nine balloon rides for two travellers is a typing mistake, and the
    // company would rather sell two than bill for seven nobody takes.
    const qty = perPerson ? Math.min(Math.max(Math.round(pick.qty ?? heads), 1), heads) : 1;
    const times = PER_DAY.has(addon.unit) ? days : PER_NIGHT.has(addon.unit) ? nights : 1;
    const multiplier = qty * times;

    lines.push({
      code: addon.code,
      unit: addon.unit,
      qty,
      days: times,
      totalMinor: addon.priceMinor * multiplier,
      costMinor: addon.costMinor * multiplier,
    });
  }

  return {
    lines,
    totalMinor: lines.reduce((sum, line) => sum + line.totalMinor, 0),
    costMinor: lines.reduce((sum, line) => sum + line.costMinor, 0),
  };
}
