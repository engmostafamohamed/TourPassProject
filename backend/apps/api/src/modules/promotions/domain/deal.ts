/**
 * Whether a programme's deal is running, and what it takes off.
 *
 * A deal is the one discount a visitor sees before they have entered anything: it is on the card,
 * on the page and in the quote, so the question "is it live?" is asked from several places and
 * has to have one answer.
 */

export interface DealRow {
  offPct: number;
  /** When it stops. Null on a deal that runs until somebody switches it off. */
  endsAt: Date | null;
  /** The prototype restarts the countdown at zero. We do not — see `LiveDeal.endsAt`. */
  rolling: boolean;
  seatLimit: number | null;
  seatsSold: number;
  active: boolean;
}

export interface LiveDeal {
  offPct: number;
  /**
   * When the price goes back up, or null when nothing has been promised.
   *
   * **A rolling deal reports null rather than a fresh countdown.** The prototype restarts the
   * clock so a demo never shows an expired offer; doing that to a customer is a countdown that
   * never runs out, which is a lie about scarcity and in several places an unlawful one. A deal
   * with no end date is still a deal — it just does not get a clock.
   */
  endsAt: Date | null;
  /** Seats left at this price, or null when the deal is not limited. */
  seatsLeft: number | null;
}

/** Nothing running: a quote asks for `offPct` and 0 is the honest answer. */
export const NO_DEAL: LiveDeal = { offPct: 0, endsAt: null, seatsLeft: null };

/**
 * The deal as a visitor may be shown it, or `NO_DEAL`.
 *
 * Switched off, finished, or sold out at the discount — all three are "no deal", because all
 * three mean the next person to book pays the standard price.
 *
 * Selling out is ours and not the prototype's, which only ever checks the clock: a seat limit
 * nobody enforces is decoration, and "6 seats left at this price" has to be true.
 */
export function liveDeal(deal: DealRow | null, now: Date = new Date()): LiveDeal {
  if (!deal || !deal.active || deal.offPct <= 0) return NO_DEAL;

  const endsAt = deal.rolling ? null : deal.endsAt;
  if (!deal.rolling && deal.endsAt !== null && deal.endsAt.getTime() <= now.getTime()) {
    return NO_DEAL;
  }

  const seatsLeft = deal.seatLimit === null ? null : Math.max(deal.seatLimit - deal.seatsSold, 0);
  if (seatsLeft === 0) return NO_DEAL;

  return { offPct: deal.offPct, endsAt, seatsLeft };
}
