import { Injectable } from '@nestjs/common';
import { translatedOf } from '@tourpass/shared';

import { ConfigService } from '../../../../platform/config/config.service.js';
import type { PrismaTransaction } from '../../../../platform/database/index.js';
import { bookLink } from '../../../catalog/index.js';
import { NotifyCommand } from '../../../notifications/index.js';

/**
 * The email a traveller gets when the seats held for them go back on sale — `UC-J01`'s criterion
 * that *the traveller is told*, which has been open on a Done issue since 2026-12-21.
 *
 * **Both halves existed and nothing joined them.** `TP-103` built the `hold_expired` template,
 * its payload type and its test; `TP-76` releases an unpaid hold every five minutes and said on
 * its own issue that the email was not built *because nothing in the product could send one* —
 * `TP-103` landed two days later and nobody came back. Until this file, a grep for the template
 * found it reached only by `templates.spec.ts`, so a party whose hold lapsed lost its seats in
 * silence.
 *
 * ## Why this is a call inside the transaction and not a `BookingCancelled` handler
 *
 * `TP-459` is written as *"write a handler for `event.BookingCancelled`"*, and that is the wrong
 * shape here. Three reasons, in the order they decide it:
 *
 * 1. **pg-boss delivers at least once.** A handler that writes an outbox row can be handed the
 *    same event twice, and `outbox_messages` has no unique key that would stop the second — so
 *    the traveller is told twice that their seats are gone. `D53` made exactly this ruling for
 *    the confirmation email a week ago, and `SendPaymentEmailCommand` states it in its own
 *    comment. `ExpireHoldCommand`'s transaction is where the booking stops being held, so a row
 *    written inside it is written once or not at all.
 * 2. **A handler could not tell a fresh cancellation from a redelivery.** The event carries
 *    `bookingId`, `reference`, `departureId`, `seats` and `reason` — none of the customer, the
 *    language, the programme or the date this message needs — so a handler must re-read the
 *    booking anyway, and by then it says `cancelled` whether it happened a second ago or an hour
 *    ago. The transaction knows, because it is the thing doing it.
 * 3. **An event is for another module.** `SendPaymentEmailCommand` draws the line: the voucher
 *    release and the waitlist offer read `BookingCancelled` because `promotions` and
 *    `availability` own those tables and cannot be called from here. Email is not one of those —
 *    this module owns every fact the message carries, and `NotificationsModule` is already
 *    imported for the two emails `TP-53` writes.
 *
 * The reading is on the issue rather than taken quietly.
 *
 * ## Nothing has been charged, and the template says so
 *
 * That sentence is only safe because of the order `TP-76` runs in. `ExpireHoldsJob` asks the
 * provider **first** and expires nothing it was told was paid, and a succeeded payment would have
 * confirmed the booking out of this job's reach anyway (`D31 §2`). So a booking that reaches here
 * — `held` or `pending_payment` alike — has no money against it, and the copy is true for both.
 */
@Injectable()
export class SendHoldExpiredEmailCommand {
  constructor(
    private readonly notify: NotifyCommand,
    private readonly config: ConfigService,
  ) {}

  async run(tx: PrismaTransaction, bookingId: string): Promise<void> {
    const booking = await tx.booking.findUniqueOrThrow({
      where: { id: bookingId },
      select: {
        ref: true,
        startDate: true,
        customer: { select: { firstName: true, email: true, locale: true } },
        programme: { select: { slug: true, title: true } },
      },
    });

    await this.notify.run(
      tx,
      {
        recipient: { email: booking.customer.email, locale: booking.customer.locale },
        subject: { kind: 'booking', id: bookingId },
      },
      {
        template: 'hold_expired',
        payload: {
          reference: booking.ref,
          firstName: booking.customer.firstName,
          programme: translatedOf(booking.programme.title),
          // A `date` column, which Prisma hands back as midnight UTC, so this is the day that was
          // stored and not a conversion of "now" — the `cairoDay` question (`D12`, `TP-36`) is
          // about what today is, and this is the trip's own date.
          startDate: booking.startDate.toISOString().slice(0, 10),
          // The programme, not the booking: the booking is cancelled, and sending somebody back
          // to a dead reference is worse than sending them nowhere. They start again from the
          // trip they wanted.
          bookUrl: bookLink(this.config.publicWebsiteUrl, booking.programme.slug),
        },
      },
    );
  }
}
