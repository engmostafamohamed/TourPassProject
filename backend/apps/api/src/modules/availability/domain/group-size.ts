/**
 * How many people one booking may hold, and whether a given group is one of them.
 *
 * Separate from `seat-capacity.ts` because the two ceilings have different reasons. The seats
 * left are how much room the coach still has; the group limits are what the programme will sell
 * — a trip that does not run for fewer than four people, and a booking form that will not take
 * a coach party. A visitor meets both at the same moment and has to be told which one stopped
 * them, so each is answered separately rather than folded into one "no".
 *
 * Ported from `submitDate` in `design/tourpass-booking.html`, which checks the minimum and the
 * seats left, and from the `+` buttons beside the traveller counts, which stop at
 * `min(maxPax, dep.left)`.
 */

/** Why a group may not book at all, whatever date it picks. */
export type GroupSizeProblem = 'below_minimum' | 'above_maximum';

export interface GroupLimits {
  /** The smallest group the trip runs for. */
  minPax: number;
  /** The largest group one booking may hold. */
  maxPax: number;
}

/**
 * Whether the group itself is allowed, before any date is involved.
 *
 * Date-independent on purpose: this is the message that belongs beside the traveller counts,
 * not beside a date, and a page that showed "that date is full" to somebody who asked for
 * twenty travellers would be sending them to try the next date forever.
 */
export function groupSizeProblem(limits: GroupLimits, travellers: number): GroupSizeProblem | null {
  if (travellers < limits.minPax) return 'below_minimum';
  if (travellers > limits.maxPax) return 'above_maximum';

  return null;
}

/**
 * The largest group this one date can take: the booking ceiling or the seats left, whichever
 * is lower. Never negative, for the reason `seatsLeft` is never negative — an oversold row
 * should offer nothing, not a negative number of places.
 */
export function largestGroupFor(limits: GroupLimits, seatsLeft: number): number {
  return Math.max(Math.min(limits.maxPax, seatsLeft), 0);
}

/**
 * Whether this date has room for this group.
 *
 * Only about the seats. A group below the trip's minimum fits every date and may still not
 * book, which `groupSizeProblem` is what answers.
 */
export function dateHasRoomFor(limits: GroupLimits, seatsLeft: number, travellers: number): boolean {
  return travellers > 0 && travellers <= largestGroupFor(limits, seatsLeft);
}
