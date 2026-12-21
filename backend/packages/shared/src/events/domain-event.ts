/**
 * Every cross-module event, and the shape of what it carries.
 *
 * One file so a producer and a consumer cannot disagree about a payload. The names are past
 * tense, which `CLAUDE.md` asks for: an event states that something *has happened*, and a
 * handler that fails cannot un-happen it.
 *
 * **A payload carries identifiers, not rows.** By the time a handler runs, the row may have
 * moved on — a booking confirmed and then cancelled within the minute is an ordinary Tuesday —
 * so a handler re-reads what it needs and the event only says *which* thing changed. The one
 * exception is a value the handler cannot recover afterwards, and there is none of those yet.
 *
 * **The feature that needs an event publishes it**, since only that feature knows which
 * transaction the event belongs inside — `TP-92` built the bus and proved it, and deliberately
 * published nothing. `BookingCancelled` is the first one anything sends (`TP-76`); the other
 * three are still waiting for `TP-41` and `TP-101` to add a line each, and every entry below
 * names the code that will.
 */
export interface DomainEventPayloads {
  /**
   * Seats are held for a booking that has not been paid for (`TP-41`).
   *
   * Published by `CreateBookingCommand`. `UC-J01` (`TP-76`) is what expires the hold, and it
   * works off `heldUntil` rather than this event: a job that must not miss a booking cannot
   * depend on a message having been delivered.
   */
  BookingHeld: { bookingId: string; reference: string; heldUntil: string };

  /**
   * A held booking became confirmed, which only a payment event can do (`D31 §2`).
   *
   * Published by `HandleWebhookCommand` (`TP-101`). `TP-53`'s confirmation email is the first
   * consumer that will want it.
   */
  BookingConfirmed: { bookingId: string; reference: string; customerId: string };

  /**
   * Money arrived and was recorded (`TP-45`, `TP-101`).
   *
   * Separate from `BookingConfirmed` because a balance payment confirms nothing — the booking is
   * already confirmed — and an invoice still has to be written for it.
   */
  PaymentSucceeded: { paymentId: string; bookingId: string; amountMinor: number; currency: string };

  /**
   * A booking is off, and its seats have gone back.
   *
   * Published by `ExpireHoldCommand` (`UC-J01`, `TP-76`), and later by the traveller's own
   * cancellation (`UC-B13`) and an admin's (`UC-S14`) — which is why `reason` is on it. Two
   * handlers want the same fact for different purposes: the waitlist wants seats
   * (`UC-J03`, flow 3 of the sequence diagrams), and the email wants to say the right thing, and
   * "your hold has ended, book again" is not what to send somebody who asked to cancel.
   *
   * `seats` and `departureId` are on it although a handler could re-read them, which is the one
   * exception this file's own rule allows: by the time the waitlist runs, the booking's seats
   * have **already been given back**, so the row no longer says how many came free.
   */
  BookingCancelled: {
    bookingId: string;
    reference: string;
    departureId: string | null;
    seats: number;
    reason: BookingCancelReason;
  };
}

/**
 * Why a booking ended.
 *
 * `hold_expired` is the only one anything publishes today (`TP-76`); the other two are named
 * because the event is read by handlers that must behave differently for them, and a consumer
 * written against a one-member union would have to change when the second arrives.
 */
export type BookingCancelReason = 'hold_expired' | 'traveller' | 'admin';

/** The name of an event, as both the publisher and the handler spell it. */
export type DomainEventName = keyof DomainEventPayloads;

/**
 * The queue an event is delivered on.
 *
 * Prefixed so an event can never collide with a job's queue: `expire-sessions` is a thing we
 * ask for, `event.BookingConfirmed` is a thing that happened, and the two want different
 * retry behaviour.
 */
export function eventQueue(name: DomainEventName): string {
  return `event.${name}`;
}

/** Every event name, for the deploy step that has to create a queue for each one. */
export const DOMAIN_EVENT_NAMES = [
  'BookingHeld',
  'BookingConfirmed',
  'PaymentSucceeded',
  'BookingCancelled',
] as const satisfies readonly DomainEventName[];
