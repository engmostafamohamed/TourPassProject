import { Injectable } from '@nestjs/common';

import type { PrismaTransaction } from '../../../../platform/database/index.js';
import { EventBus } from '../../../../platform/events/event-bus.js';
import { TakeSeatsCommand } from '../../../availability/index.js';
import { assertBookingMove, type BookingStatus } from '../../domain/booking.js';
import type { RefundReason } from '../../domain/cancellation-policy.js';
import { seatsHeldBy } from '../../domain/hold.js';

/**
 * Why a booking was cancelled, as `BookingCancelReason` spells it.
 *
 * **It is not written to a column, and there is none to write it to.** It travels on the event,
 * which is where every consumer reads it; a `cancel_reason` column would be a column with no
 * reader, and `ExpireHoldCommand` has cancelled bookings without one since `TP-76`. The admin
 * screen that wants to show it is `TP-11`, and it can add the column with the reader in the same
 * change.
 */
export type CancelledBy = 'traveller' | 'admin';

export interface CancelBooking {
  bookingId: string;
  reason: CancelledBy;
  /** What the policy decided, written on the booking so criterion 3's refusal is saved. */
  refund: { refundMinor: number; reason: RefundReason };
}

/** What the cancellation freed, so the caller can say what it did. */
export interface CancelledBooking {
  reference: string;
  seatsReleased: number;
}

/**
 * Cancels one booking and gives its seats back — `UC-B13` (`TP-52`).
 *
 * **It takes the caller's transaction**, unlike `ExpireHoldCommand`, which opens its own. A
 * traveller's cancellation has a refund to arrange beside it, and the refund rows have to be
 * written with the cancellation or not at all: a committed cancellation with no record of what is
 * owed is a booking whose seats are gone and whose money nobody is chasing.
 *
 * **The seats go back before the status changes**, for the reason `TakeSeatsCommand` takes them
 * before the booking is written: the departure row is locked for the rest of the transaction
 * either way, so a booking that is already cancelled can never be waiting on a release that
 * failed.
 *
 * **It decides nothing about money.** `refundOnCancellation` decides, from the terms the booking
 * agreed to, and the figure arrives here already made — this command's job is to write it down
 * and to make sure that the seats, the status and the reason move together. A command that
 * computed the refund *and* released the seats would be the module deciding a price, which is
 * exactly the shape `pricing` exists to keep out of here.
 */
@Injectable()
export class CancelBookingCommand {
  constructor(
    private readonly takeSeats: TakeSeatsCommand,
    private readonly events: EventBus,
  ) {}

  async run(tx: PrismaTransaction, input: CancelBooking): Promise<CancelledBooking> {
    // Re-read inside the caller's transaction, and locked by the seat release a moment later.
    // Whatever decided to cancel did so on a row read some milliseconds ago, and the commonest
    // thing to have happened since is the traveller pressing the button twice.
    const booking = await tx.booking.findUniqueOrThrow({
      where: { id: input.bookingId },
      select: { id: true, ref: true, status: true, departureId: true, adults: true, children: true },
    });

    const seats = seatsHeldBy(booking);

    if (booking.departureId !== null && seats > 0) {
      await this.takeSeats.release(tx, booking.departureId, seats);
    }

    // Throws on a second cancellation, rather than releasing the seats twice: `cancelled` is
    // final and `from === to` is refused on purpose (`TP-370`). The controller turns that into a
    // 409, which is the honest answer to "cancel this again".
    assertBookingMove(booking.status as BookingStatus, 'cancelled');

    await tx.booking.update({
      where: { id: booking.id },
      data: {
        status: 'cancelled',
        cancelledAt: new Date(),
        // **Saved even when it is nothing** (criterion 3). `refundMinor: 0` with a reason beside
        // it says *the policy gave nothing back and here is why*; null says nobody cancelled.
        refundMinor: input.refund.refundMinor,
        refundReason: input.refund.reason,
        // Or `UC-J01` would find this booking again and release seats that are already back.
        heldUntil: null,
        version: { increment: 1 },
      },
    });

    // Inside the transaction, which is the only place `publish` can be called (`D2`, `TP-92`).
    // `TP-46` gives the voucher use back on this event and `UC-J03` offers the seat to the
    // waitlist, so a cancellation that rolled back must never have been announced.
    await this.events.publish(tx, 'BookingCancelled', {
      bookingId: booking.id,
      reference: booking.ref,
      departureId: booking.departureId,
      seats,
      reason: input.reason,
    });

    return { reference: booking.ref, seatsReleased: seats };
  }
}
