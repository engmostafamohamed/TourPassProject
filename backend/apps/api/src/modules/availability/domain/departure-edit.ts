/**
 * What a planner may change about one departure, and what is refused — `UC-S04`, criteria 2 and 3.
 *
 * ## Why there is no table of allowed moves
 *
 * `booking.ts` and `payment.ts` each declare one (`TP-370`), because a booking and a payment move
 * through their statuses in an order the business depends on. A departure does not. `open`,
 * `guaranteed` and `closed` are three things a manager says about a date, and every move between
 * them happens: a departure reaches its minimum and is guaranteed, a guide falls ill and it is
 * closed, the guide recovers and it is open again. Writing a table here would be inventing a rule
 * nobody asked for and then having to break it.
 *
 * **Closing a departure that has bookings is allowed on purpose.** The trip still runs and those
 * travellers still travel; `closed` stops it being *sold*, which is exactly what somebody does
 * when a coach is full to the driver's satisfaction rather than to its seat count. `availabilityOf`
 * already treats `closed` as full to a visitor.
 *
 * ## The one rule with a person on the end of it
 *
 * Seats may not go below the number already sold. Those travellers hold a confirmed booking, and
 * the failure is not a wrong number in a database — it is a guide at an airport counting twelve
 * heads for a coach of ten. `seatsSold` is only ever changed inside the booking transaction with
 * the row locked (`TP-99`), so the number this is compared against has to be read inside the
 * transaction that writes, not the one that rendered the form.
 */
import { fieldProblem, type FieldProblem } from '@tourpass/shared';

/**
 * Equal to the `departure_status` enum, asserted in the spec.
 *
 * `seat-capacity.ts` had written the same three words out as a union since `TP-35` and nothing
 * tied the two together; the list lives here, where the spec compares it with the database's own,
 * and that file now re-exports the type from it. Two copies of one rule is one copy and one bug,
 * which this repository has recorded eleven times.
 */
export const DEPARTURE_STATUSES = ['open', 'guaranteed', 'closed'] as const;

export type DepartureStatus = (typeof DEPARTURE_STATUSES)[number];

/**
 * The most seats one departure may carry.
 *
 * A bound rather than a rule from the prototype, which clamps a seat count to at least 1 and
 * names no ceiling. Without one a mistyped `1600` publishes a date that can never sell out, so
 * the waitlist never opens and `guaranteed` never means anything. 500 is past any coach, boat or
 * hotel this product sells and well short of a typo.
 */
export const MAX_SEATS_PER_DEPARTURE = 500;

/** What a planner may send for one departure. Every field is required: this is a whole form. */
export interface DepartureEdits {
  seats: number;
  status: DepartureStatus;
  /** Minor units, or null to fall back to the programme's own price. */
  priceOverrideMinor: number | null;
  guideId: string | null;
}

export type DepartureProblem =
  'seats_below_sold' | 'seats_not_positive' | 'seats_too_many' | 'price_not_positive' | 'unknown_guide';

/**
 * What is wrong with this edit, given what the departure has actually sold.
 *
 * `seatsSold` comes from the row inside the writing transaction. Passing it in rather than
 * reading it here is what keeps this a pure function, and what makes the ordering visible at the
 * call site: the lock, then this, then the write.
 */
export function departureProblem(edits: DepartureEdits, seatsSold: number): DepartureProblem | null {
  if (!Number.isInteger(edits.seats) || edits.seats < 1) return 'seats_not_positive';
  if (edits.seats > MAX_SEATS_PER_DEPARTURE) return 'seats_too_many';
  if (edits.seats < seatsSold) return 'seats_below_sold';
  if (edits.priceOverrideMinor !== null && edits.priceOverrideMinor < 1) return 'price_not_positive';

  return null;
}

/**
 * The messages, written for the planner rather than for a log.
 *
 * `seats_below_sold` says the number, because *"you cannot do that"* sends somebody to count the
 * bookings themselves and the server already knows.
 */
export function departureMessage(problem: DepartureProblem, seatsSold: number): string {
  switch (problem) {
    case 'seats_below_sold':
      return `This departure has already sold ${String(seatsSold)} seats, so it cannot carry fewer.`;
    case 'seats_not_positive':
      return 'A departure needs at least one seat. Close it instead of emptying it.';
    case 'seats_too_many':
      return `A departure may carry at most ${String(MAX_SEATS_PER_DEPARTURE)} seats.`;
    case 'price_not_positive':
      return 'A price for this date has to be more than nothing. Clear it to use the trip price.';
    case 'unknown_guide':
      return 'No guide with that id.';
  }
}

/**
 * The refusal in `D51`'s one shape, with the path into the body the form reads a control by.
 *
 * The switch carries **no `default`**, so a sixth problem fails to compile rather than reaching a
 * client as a field problem with no field named.
 */
export function departureFieldProblem(
  problem: DepartureProblem,
  seatsSold: number,
): { fields: FieldProblem[]; message: string } {
  const message = departureMessage(problem, seatsSold);

  const path = ((): string => {
    switch (problem) {
      case 'seats_below_sold':
      case 'seats_not_positive':
      case 'seats_too_many':
        return 'seats';
      case 'price_not_positive':
        return 'priceOverrideMinor';
      case 'unknown_guide':
        return 'guideId';
    }
  })();

  return { ...fieldProblem(path, problem, message), message };
}
