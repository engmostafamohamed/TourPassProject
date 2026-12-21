import type { BookingStatus } from './booking.js';

/**
 * When a hold has run out, and which bookings a hold can run out on (`UC-J01`, `TP-76`).
 *
 * The rule itself is one comparison, and that is the point of giving it a file: the job that
 * acts on it reads a hundred rows and writes to three tables, and a reader should be able to
 * check *which* bookings it touches without following any of that.
 */

/**
 * The statuses a hold still means something in.
 *
 * **`pending_payment` is on the list and that surprised me**, so it is worth the sentence.
 * `heldUntil` is set once, by `CreateBookingCommand`, and nothing extends it: starting a payment
 * moves the booking to `pending_payment` and leaves the hold exactly where it was
 * (`CreatePaymentIntentCommand` touches neither). So a traveller who reaches the checkout and
 * never pays leaves seats held just as surely as one who never gets that far — and a job that
 * only looked at `held` would release the first kind and never the second.
 *
 * The seeded data says the same thing: all four bookings with a failed payment sit in
 * `pending_payment` with their hold already lapsed.
 *
 * A `confirmed` booking is not here because `heldUntil` is cleared when the money arrives
 * (`HandleWebhookCommand`), and `completed` and `cancelled` are final — their seats have either
 * been travelled on or already given back.
 */
export const HOLDABLE_STATUSES = ['held', 'pending_payment'] as const satisfies readonly BookingStatus[];

export type HoldableStatus = (typeof HOLDABLE_STATUSES)[number];

/** True when this status is one a hold can still lapse in. */
export const canHoldLapse = (status: BookingStatus): status is HoldableStatus =>
  (HOLDABLE_STATUSES as readonly BookingStatus[]).includes(status);

/** What the job needs to decide about one booking. Deliberately not the whole row. */
export interface HeldBooking {
  status: BookingStatus;
  /** Null for a booking whose seats were never held — nothing to expire. */
  heldUntil: Date | null;
}

/**
 * True when this booking's seats should go back.
 *
 * **The comparison is inclusive**: a hold that ends at exactly this instant has ended. The
 * alternative leaves a booking a single tick short of expiring until the next run, which is five
 * minutes of a seat nobody can buy for the sake of a boundary nobody can observe.
 *
 * A null `heldUntil` is **never** expired. It means one of two things, and both are "leave it
 * alone": the money arrived and the hold was cleared, or the programme arranges its dates by
 * hand and no seats were taken in the first place.
 */
export function isHoldExpired(booking: HeldBooking, now: Date): boolean {
  if (!canHoldLapse(booking.status)) return false;
  if (booking.heldUntil === null) return false;

  return booking.heldUntil.getTime() <= now.getTime();
}

/**
 * How many seats a booking is holding.
 *
 * **It has to agree with what was taken, exactly**, and that — not any rule about who occupies a
 * seat — is what decides this function. Releasing fewer seats than were taken leaks one per
 * expired hold until a departure is quietly full of nobody; releasing more oversells it. No
 * column holds the figure, so it is derived, and `expire-hold.command.ts` is the only caller.
 *
 * `CreateBookingCommand` takes `quote.pax` seats, and `pax` is `adults + payingChildren(…)`
 * (`pricing/domain/quote.ts`). The booking row stores the quote's **own** counts, so
 * `booking.children` is already the paying figure — which is zero on a programme with no child
 * rule (`D43`, ruling 3). Adults plus children off the row therefore reproduces `quote.pax`
 * without having to know that, and infants are excluded by both because they travel on a lap.
 *
 * So a child who was never charged was never given a seat either, and does not get one back
 * here. That is `D43`'s open question, not this job's to answer: it is recorded there as "decide
 * it before `TP-5`", and answering it in a release path would make the seats come back differ
 * from the seats that went, which is the one thing this function may not do.
 */
export const seatsHeldBy = (booking: { adults: number; children: number }): number =>
  Math.max(booking.adults, 0) + Math.max(booking.children, 0);
