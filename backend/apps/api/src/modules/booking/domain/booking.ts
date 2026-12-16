/**
 * A booking's status, and the only moves between them (D31 §2, `TP-370`).
 *
 * The rules this replaces are already written across `UC-B13`, `UC-J01`, `UC-J06`, `UC-S14` and
 * `UC-S15`: a completed booking cannot be cancelled, a cancelled booking cannot be refunded
 * twice, a held booking becomes confirmed only through a payment event. Each of those is one
 * `if` away from being missed, and scattered checks are how one of them eventually is. So the
 * moves are declared once, here, and every command asks this file instead of deciding.
 *
 * **The status list is the schema's, not D31's.** D31 was written on 2026-12-02 and named
 * `draft`, which has never existed, while omitting `pending_payment`, which has. `booking.prisma`
 * and `docs/structure/structure.txt` have both said `held → pending_payment → confirmed →
 * completed | cancelled` since `TP-88`, and there are 73 rows in the database carrying those
 * values. The decision register is corrected rather than the schema.
 */
import { DomainError } from '@tourpass/shared';

/**
 * Declared here rather than imported from the generated Prisma client, which is the convention
 * the other domain files follow (`seat-capacity.ts`, `addon-quote.ts`): the domain must be
 * testable without a database. `booking.spec.ts` asserts this list equals the database enum, so
 * the convenience cannot quietly become a lie — that is exactly how `TP-33` shipped a DTO enum
 * that rejected the commonest programme type there is.
 */
export type BookingStatus = 'held' | 'pending_payment' | 'confirmed' | 'completed' | 'cancelled';

/** Where a booking may go next. An empty list is a status nothing leaves. */
export const BOOKING_TRANSITIONS: Readonly<Record<BookingStatus, readonly BookingStatus[]>> = {
  // Seats are reserved and nobody has been asked for money yet. It becomes `pending_payment`
  // when the traveller goes to pay, and `cancelled` when `heldUntil` passes first (UC-J01).
  held: ['pending_payment', 'cancelled'],

  // Waiting for money. **`confirmed` is reachable from here and nowhere else**, which is D31 §2's
  // rule in one line: a booking is confirmed by a payment event, never by a screen.
  //
  // There is deliberately no way back to `held`. A failed card does not un-ask for the money: a
  // retry is a new `Payment` row against a booking that is still waiting for one. The seeded
  // data says the same thing — all four bookings with a failed payment sit here, not in `held`.
  pending_payment: ['confirmed', 'cancelled'],

  // Paid for, deposit or in full, and not yet travelled. `completed` is the trip having happened
  // (UC-J06); `cancelled` is the traveller changing their mind (UC-B13), which is where the
  // cancellation policy snapshotted on the booking decides what comes back.
  confirmed: ['completed', 'cancelled'],

  // Both final. A completed trip cannot be cancelled — there is nothing left to cancel, and
  // allowing it is how a refund gets issued for a trip somebody already went on. A cancelled
  // booking cannot be revived either: re-booking is a new booking, because the seats went back.
  completed: [],
  cancelled: [],
};

/** Every status, in the order a booking moves through them. Useful to a test and to a reader. */
export const BOOKING_STATUSES = Object.keys(BOOKING_TRANSITIONS) as readonly BookingStatus[];

/** True when nothing leaves this status. */
export const isFinalBookingStatus = (status: BookingStatus): boolean =>
  BOOKING_TRANSITIONS[status].length === 0;

/** True when the move is allowed. Staying put is not a move, and is not allowed. */
export const canMoveBooking = (from: BookingStatus, to: BookingStatus): boolean =>
  BOOKING_TRANSITIONS[from].includes(to);

/**
 * The one function that moves a booking. A command calls this and then writes the row; it never
 * assigns a status itself.
 *
 * `from === to` is refused on purpose. A command that re-confirms a confirmed booking has either
 * run twice or read a stale row, and both are worth hearing about — the quiet no-op is how a
 * second confirmation email gets sent. Where repeating really is harmless, the caller checks the
 * status first rather than asking for a move it does not need.
 */
export function assertBookingMove(from: BookingStatus, to: BookingStatus): void {
  if (canMoveBooking(from, to)) return;

  throw new DomainError('BOOKING_STATE_INVALID', `A booking cannot go from ${from} to ${to}.`, {
    from,
    to,
    allowed: BOOKING_TRANSITIONS[from],
  });
}
