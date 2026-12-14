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
  /** Days or nights charged for: 1 for anything not priced by time. */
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

const PER_TIME: ReadonlySet<AddonUnit> = new Set([
  'per_day',
  'per_night',
  'per_person_per_day',
  'per_person_per_night',
]);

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
  days: number,
): AddonQuote {
  const byCode = new Map(catalogue.map((addon) => [addon.code, addon]));
  const groupsTaken = new Set<string>();
  const lines: AddonLine[] = [];

  // A quote for nobody is still a quote for one of anything priced per person, and a trip is at
  // least a day long however the programme is written.
  const heads = Math.max(pax, 1);
  const nights = Math.max(days, 1);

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
    const times = PER_TIME.has(addon.unit) ? nights : 1;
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
