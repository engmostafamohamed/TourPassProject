/**
 * Who may wait for a seat, and when a second attempt is the same person rather than a new one.
 *
 * The waitlist exists because of a dead end. A party of four looking at a date with two seats
 * left cannot book it — `dateHasRoomFor` says so and `TP-42` renders the date disabled — and
 * before this they were told that and offered nothing. The prototype has the same hole from the
 * other side: `design/tourpass-booking.html` opens its form only on a date that is **literally**
 * full (`x.full`), while its own offer rule skips an entry whose party no longer fits
 * (`dep.left < w.pax` in `pxRemind`). So the prototype would never accept the family of four,
 * and would correctly offer them a seat if it had.
 *
 * This file closes it from one end: **the waitlist is for a party that cannot book this date**,
 * which on a date with no seats at all is everybody, and on a date with two left is anybody who
 * needs three. That is exactly the set `UC-J03` will later be able to offer something to.
 */

import { type GroupLimits, dateHasRoomFor } from './group-size.js';
import type { DepartureStatus } from './seat-capacity.js';

/**
 * The five states an entry can be in.
 *
 * Declared here rather than imported from the generated Prisma client, which is the convention
 * every other domain file follows (`booking.ts`, `seat-capacity.ts`): the domain must be
 * readable without a database. `waitlist.spec.ts` asserts this list **equals** the Prisma enum,
 * so the two cannot drift — a domain file that copies a database enum is the `TP-33` fault
 * waiting to happen.
 */
export const WAITLIST_STATUSES = ['waiting', 'offered', 'booked', 'expired', 'removed'] as const;

export type WaitlistStatus = (typeof WAITLIST_STATUSES)[number];

/** Why a party may not join this date's waitlist. */
export type WaitlistProblem =
  /** The date is past its cut-off, inside a blackout, or closed. Nobody will ever be offered it. */
  | 'date_closed'
  /** There is room for this party right now, so the answer is to book rather than to wait. */
  | 'seats_available';

export interface WaitlistAsked {
  /** `isBookable(schedule, blackouts, date, now)` — the cut-off, the blackouts and `paused`. */
  bookable: boolean;
  status: DepartureStatus;
  seatsLeft: number;
  limits: GroupLimits;
  /** How many people want to travel together. */
  pax: number;
}

/**
 * Whether this party may wait for this date, and why not.
 *
 * The order is the rule. A closed date is answered first because it is the one a visitor can do
 * nothing about: telling somebody "there is room, go and book" for a departure that left last
 * week sends them to a form that will refuse them. `seats_available` second, because it is the
 * happy refusal — the page that showed the form was reading a stale count, and the right answer
 * is the good news rather than a seat on a list.
 */
export function waitlistJoinProblem(asked: WaitlistAsked): WaitlistProblem | null {
  if (!asked.bookable || asked.status === 'closed') return 'date_closed';
  if (dateHasRoomFor(asked.limits, asked.seatsLeft, asked.pax)) return 'seats_available';

  return null;
}

/**
 * Whether an entry in this state means the person is already waiting.
 *
 * `waiting` and `offered` are plainly still in the queue. `booked` is too, in the only sense
 * that matters here: they asked for this date and they got it, so a second join is not a second
 * person, and reviving the row would erase the record that the offer worked.
 *
 * The two that do not block are the two that mean somebody stopped waiting — an offer that
 * lapsed, or an entry they withdrew. Coming back after either is a fresh request, and it reuses
 * the same row because `(departure_id, email)` is unique: one person per departure, ever.
 */
export function alreadyWaiting(status: WaitlistStatus): boolean {
  return status === 'waiting' || status === 'offered' || status === 'booked';
}
