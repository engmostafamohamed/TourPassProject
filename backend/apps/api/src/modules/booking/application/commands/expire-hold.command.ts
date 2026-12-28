import { Injectable } from '@nestjs/common';

import { PrismaService } from '../../../../platform/database/prisma.service.js';
import { EventBus } from '../../../../platform/events/event-bus.js';
import { TakeSeatsCommand } from '../../../availability/index.js';
import { assertBookingMove, type BookingStatus } from '../../domain/booking.js';
import { isHoldExpired, seatsHeldBy } from '../../domain/hold.js';
import { SendHoldExpiredEmailCommand } from './send-hold-expired-email.command.js';

/** What happened to one booking, so the job can say what it did. */
export type HoldOutcome = 'expired' | 'not_expired';

/**
 * Gives back the seats of one booking whose hold has run out, and cancels it (`UC-J01`, `TP-76`).
 *
 * This is `TP-41`'s fourth acceptance criterion — *"an expired hold releases its seats"* — which
 * `TP-41` could only do half of: setting `heldUntil` is easy, and emptying it needs something
 * that runs on its own.
 *
 * **One transaction, and the booking is re-read inside it.** The job's query found this row some
 * seconds ago and anything may have happened since: the commonest is a traveller paying during
 * the run, and releasing the seats of a booking that has just been confirmed is the worst thing
 * this job could do. So the decision is taken again here, on the row as it is now, and
 * `not_expired` is a perfectly ordinary answer rather than an error.
 *
 * **The seats go back before the status changes**, for the reason `TakeSeatsCommand` takes them
 * before the booking is written: the departure row is locked for the rest of the transaction
 * either way, so a booking that is already cancelled can never be waiting on a release that
 * failed.
 */
@Injectable()
export class ExpireHoldCommand {
  constructor(
    private readonly prisma: PrismaService,
    private readonly takeSeats: TakeSeatsCommand,
    private readonly events: EventBus,
    private readonly holdExpiredEmail: SendHoldExpiredEmailCommand,
  ) {}

  async run(bookingId: string, now: Date = new Date()): Promise<HoldOutcome> {
    return this.prisma.$transaction(async (tx) => {
      const booking = await tx.booking.findUnique({
        where: { id: bookingId },
        select: {
          id: true,
          ref: true,
          status: true,
          heldUntil: true,
          departureId: true,
          adults: true,
          children: true,
        },
      });

      // Gone, or paid, or already cancelled by somebody. All three are "nothing to do", and
      // none of them is worth failing a job over.
      if (!booking) return 'not_expired';
      if (!isHoldExpired({ status: booking.status as BookingStatus, heldUntil: booking.heldUntil }, now)) {
        return 'not_expired';
      }

      const seats = seatsHeldBy(booking);
      if (booking.departureId !== null && seats > 0) {
        await this.takeSeats.release(tx, booking.departureId, seats);
      }

      assertBookingMove(booking.status as BookingStatus, 'cancelled');

      await tx.booking.update({
        where: { id: booking.id },
        data: {
          status: 'cancelled',
          // Cleared, or the next run would find this booking again and release its seats twice.
          // Nothing else reads it once the booking is cancelled, which is why there is no
          // separate "expired at" column to write: `UC-B13`'s own cancellation will want one
          // and can add it, and inventing it here for a job nobody reads would be a column
          // without a reader.
          heldUntil: null,
          version: { increment: 1 },
        },
      });

      // `UC-J01`'s last criterion: the traveller is told (`TP-459`). Written here, in the
      // transaction that cancelled the booking, rather than by a `BookingCancelled` handler —
      // pg-boss delivers at least once and `outbox_messages` has no unique key, so a handler
      // would eventually tell somebody twice. `SendHoldExpiredEmailCommand` explains the ruling
      // and `D53` is where it was first made.
      await this.holdExpiredEmail.run(tx, booking.id);

      // Inside the transaction, which is the only place `publish` can be called (`D2`, `TP-92`).
      // If the commit fails, the waitlist is never told about seats that never came free.
      await this.events.publish(tx, 'BookingCancelled', {
        bookingId: booking.id,
        reference: booking.ref,
        departureId: booking.departureId,
        seats,
        reason: 'hold_expired',
      });

      return 'expired';
    });
  }
}
