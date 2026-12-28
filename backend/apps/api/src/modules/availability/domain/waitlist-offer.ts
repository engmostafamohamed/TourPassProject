/**
 * Which waiting parties get the seats that just came free, and for how long (`UC-J03`, `TP-78`).
 *
 * `TP-47` put people on the list and could offer them nothing: `waitlist_entries` has carried
 * `offered_at` and `offer_expires_at` since `TP-88` with nothing writing to either, and
 * `seat-available.tsx` has carried the email since `TP-103` with nothing sending it. This is the
 * rule that joins them.
 *
 * ## An offer holds the seats, and the copy is why
 *
 * The email written for this says *"Seats held for you"* and *"Yours until"*. That is a promise,
 * so the seats really are taken out of what anybody else can book — `seatsLeft` subtracts a live
 * offer, exactly as it subtracts a sold seat — and the booking link is what claims them. The
 * alternative was the prototype's own wording, *"book it before it fills"*, which holds nothing
 * and lets a passer-by take the seat while the offer is still open; it was weighed and refused,
 * because somebody who opens the email twenty hours later and finds the date full again is back
 * at the dead end the waitlist exists to close.
 *
 * ## Oldest first, and skipped rather than stopped
 *
 * The criterion is *"the oldest waitlist entries **that fit**"*, and the prototype agrees in
 * code: `pxRemind` iterates the list oldest first and `return`s — continues — on an entry whose
 * party no longer fits (`dep.left < w.pax`). So a party of three waiting ahead of a couple does
 * not block the couple when two seats come free. It is not queue-jumping: the three were never
 * in that queue, because there was never a seat for them in it. Which is also why nothing
 * anywhere publishes a queue position (`TP-47`) — there is no single line to be third in.
 */

import { type GroupLimits, dateHasRoomFor } from './group-size.js';

/**
 * How long an offer lasts.
 *
 * The acceptance criterion names it: *"given an offer is not used within 24 hours, then it
 * expires and the next person is offered"*. A constant and not a setting, for the reason
 * `RESET_CODE_MINUTES` is one — it is the rule itself, not a dial, and the day somebody wants to
 * change it the question is whether a held seat should sit idle for longer, which is a decision
 * rather than a configuration value.
 */
export const OFFER_HOURS = 24;

const HOUR_MS = 60 * 60 * 1000;

/** When an offer made now lapses. */
export function offerExpiresAt(offeredAt: Date): Date {
  return new Date(offeredAt.getTime() + OFFER_HOURS * HOUR_MS);
}

/** One entry as this rule needs to see it. */
export interface WaitingEntry {
  id: string;
  /** How many people want to travel together. */
  pax: number;
}

/** An entry that is getting the seats it waited for. */
export interface PlannedOffer {
  entryId: string;
  seats: number;
}

export interface OfferPlan {
  offers: PlannedOffer[];
  /** Seats nothing on the list could use, which stay on sale to everybody else. */
  seatsLeftOver: number;
}

/**
 * Hands out `seatsFree` to the waiting parties, oldest first.
 *
 * `entries` must already be in the order they joined; the caller reads them that way from the
 * index that exists for it. The ceiling is `dateHasRoomFor`, the same one `fitsGroup` and the
 * booking itself use, so a party of twenty on a programme whose largest booking is twelve is
 * never offered a seat it could not then book — the two paths disagreeing about the size of a
 * party is the defect `TP-453` was raised for.
 *
 * No two offers ever name the same seat: each one is subtracted before the next is considered,
 * so even if every party offered one books the same minute, the departure cannot oversell.
 */
export function planOffers(input: {
  seatsFree: number;
  limits: GroupLimits;
  entries: readonly WaitingEntry[];
}): OfferPlan {
  const offers: PlannedOffer[] = [];
  let remaining = Math.max(input.seatsFree, 0);

  for (const entry of input.entries) {
    if (remaining === 0) break;
    if (!dateHasRoomFor(input.limits, remaining, entry.pax)) continue;

    offers.push({ entryId: entry.id, seats: entry.pax });
    remaining -= entry.pax;
  }

  return { offers, seatsLeftOver: remaining };
}
