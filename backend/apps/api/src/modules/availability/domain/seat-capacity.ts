/**
 * How many seats are left on a departure, and what that means for the page.
 *
 * Separate from the schedule because it answers a different question at a different moment:
 * the schedule decides which dates exist, this decides what a visitor can do with one. It is
 * also the half that changes while somebody is looking at the page.
 */

export type { DepartureStatus } from './departure-edit.js';
import type { DepartureStatus } from './departure-edit.js';

export interface DepartureSeats {
  seats: number;
  seatsSold: number;
  /**
   * Seats a live waitlist offer is holding (`TP-78`).
   *
   * Required and not optional, although it is 0 nearly everywhere, because the compiler asking
   * every caller is the point: a read path that forgets it shows a seat that is promised to
   * somebody, and the email promising it says *"Seats held for you"*. The same call
   * `PaymentRow.refundForId` is (`TP-52`) — required and allowed to be nothing.
   */
  seatsOffered: number;
  status: DepartureStatus;
}

/** What the page needs to decide between "Book", "Full" and "Join the waitlist". */
export interface SeatAvailability {
  seatsLeft: number;
  full: boolean;
  /** The trip runs whatever happens — the prototype's badge. */
  guaranteed: boolean;
}

/**
 * What anybody may still book: the seats, less the sold ones, less the ones a waitlist offer is
 * holding.
 *
 * **This is the one definition**, and `get-quote.query.ts` had a second copy of it until
 * `TP-78` — two copies of one rule is one copy and one bug, and that one would have gone on
 * selling a held seat while this one stopped.
 *
 * Never negative. Overselling is supposed to be impossible, but if a row ever says 18 sold of
 * 16, a page showing "-2 seats left" is worse than one showing "Full": the second is still
 * true, and it stops the sale.
 */
export function seatsLeft(departure: DepartureSeats): number {
  return Math.max(departure.seats - departure.seatsSold - departure.seatsOffered, 0);
}

export function availabilityOf(departure: DepartureSeats): SeatAvailability {
  const left = seatsLeft(departure);

  return {
    seatsLeft: left,
    // `closed` is full as far as a visitor is concerned: the reason differs, the answer does not.
    full: left === 0 || departure.status === 'closed',
    guaranteed: departure.status === 'guaranteed',
  };
}

/**
 * Whether the waitlist should be offered.
 *
 * Only on a departure that is full and still open for booking — joining the waitlist for a date
 * whose cut-off has passed collects an address nobody will ever write to.
 */
export function waitlistAvailable(departure: DepartureSeats, stillBookable: boolean): boolean {
  return stillBookable && availabilityOf(departure).full && departure.status !== 'closed';
}
