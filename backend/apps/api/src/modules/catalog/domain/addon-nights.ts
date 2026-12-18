/**
 * Which nights of an event add-on are still worth offering.
 *
 * An add-on sold for a particular night — the Sound and Light show is the prototype's only one —
 * carries its own seats, quite separate from the trip's. A visitor on a departure with plenty of
 * room can still be unable to get a ticket for Thursday.
 *
 * Two things disqualify a night, and they are the same answer to a visitor: **it is full**, or
 * **it has already been**. The second is not hypothetical — every one of the 21 nights the seed
 * carries is in the past, because the prototype's demo data was written in October 2026.
 */

export interface AddonNight {
  /** `2026-10-29`, a calendar day: a night is a date, not an instant (D12). */
  date: string;
  seats: number;
  seatsSold: number;
  active: boolean;
}

export interface OfferableNight {
  date: string;
  seatsLeft: number;
}

/**
 * The nights that can still be sold, soonest first.
 *
 * `today` is a calendar day, `2026-12-17`, and is compared as a string: both sides are
 * `YYYY-MM-DD`, which sorts the same way it reads, and turning either into a `Date` to compare
 * them would introduce a timezone where there is none. A night happening tonight still counts —
 * the show has not been yet.
 */
export function offerableNights(nights: readonly AddonNight[], today: string): OfferableNight[] {
  return nights
    .filter((night) => night.active && night.date >= today && night.seats > night.seatsSold)
    .map((night) => ({ date: night.date, seatsLeft: night.seats - night.seatsSold }))
    .sort((a, b) => a.date.localeCompare(b.date));
}

/**
 * Whether an add-on is sold by the night at all.
 *
 * Having nights is what makes one an event add-on: `AddonKind` has no `event` member, because
 * the prototype's thirteen kinds fold onto the schema's eight and `event` folds onto `activity`.
 * The rows are the only thing that says so, which is also the honest test — an add-on nobody has
 * put a night against cannot be sold by the night, whatever it is called.
 */
export function isSoldByNight(nights: readonly AddonNight[]): boolean {
  return nights.length > 0;
}
