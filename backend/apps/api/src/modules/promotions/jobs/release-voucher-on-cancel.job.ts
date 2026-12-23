import { Injectable } from '@nestjs/common';
import { eventQueue, type DomainEventPayloads } from '@tourpass/shared';

import { Job } from '../../../platform/jobs/job.decorator.js';
import { PinoLogger } from '../../../platform/logger/pino.logger.js';
import { ReleaseVoucherCommand } from '../application/commands/release-voucher.command.js';

/**
 * Gives the voucher use back when a booking is cancelled -- `UC-B06`'s third criterion, and the
 * first thing in this repository that **consumes** a domain event.
 *
 * `TP-92` built the bus and deliberately published nothing; `TP-76` made `BookingCancelled` the
 * first event anything sends, and nothing has ever read one. The queue has existed and been empty
 * since the deploy step created it.
 *
 * **Why an event and not a call inside the cancellation.** The seats come back in the same
 * transaction as the cancellation because overselling is immediate and visible; a voucher use is
 * neither, and `promotions` owns the `vouchers` table. A booking module reaching into it would be
 * a second module deciding a promotions rule, which is the one thing the boundaries exist to stop
 * -- and `structure.txt` has planned this as a listener since before the bus existed.
 *
 * **It must be idempotent**, since pg-boss delivers at least once. `ReleaseVoucherCommand` is:
 * it deletes the redemption row and decrements together, so a second delivery finds no row.
 */
@Injectable()
export class ReleaseVoucherOnCancelJob {
  constructor(
    private readonly release: ReleaseVoucherCommand,
    private readonly logger: PinoLogger,
  ) {}

  @Job(eventQueue('BookingCancelled'))
  async run(event: DomainEventPayloads['BookingCancelled']): Promise<void> {
    // The payload arrives as JSON from another process, so the type above is a claim and not a
    // fact. A job that can never succeed must not be retried five times and dead-lettered: that
    // turns one bad message into an hour of noise and an alert about the wrong thing.
    if (typeof event?.bookingId !== 'string' || event.bookingId === '') {
      this.logger.error(
        `BookingCancelled arrived with no booking id and was dropped: ${JSON.stringify(event)}`,
        undefined,
        'ReleaseVoucherOnCancel',
      );
      return;
    }

    const released = await this.release.run(event.bookingId);

    // Only when something happened. Most cancelled bookings carry no voucher, and a line for each
    // of those is a log nobody reads -- unlike a sweep, whose "0 deleted" proves it ran at all.
    if (released > 0) {
      this.logger.log(
        `Booking ${event.reference} was cancelled (${event.reason}), so its voucher use was given back`,
        'ReleaseVoucherOnCancel',
      );
    }
  }
}
