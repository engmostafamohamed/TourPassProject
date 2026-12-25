import { Injectable } from '@nestjs/common';
import { cairoDay, translatedOf } from '@tourpass/shared';

import { ConfigService } from '../../../../platform/config/config.service.js';
import type { PrismaTransaction } from '../../../../platform/database/index.js';
import { NotifyCommand } from '../../../notifications/index.js';
import { tripLink } from '../../domain/trip-link.js';

/** What happened, as the command that applied the payment knows it. */
export interface PaymentApplied {
  bookingId: string;
  /** What this payment was for, in minor units. */
  amountMinor: number;
  /**
   * True when this payment is what moved the booking to `confirmed`.
   *
   * It decides **which** of the two emails is written, and the decision has to be made here
   * rather than read off the row: by the time this runs, the booking says `confirmed` either way.
   */
  confirmedNow: boolean;
  /**
   * The number of the invoice this payment's booking was invoiced under, or null.
   *
   * Passed in rather than read: `TP-371` issues the invoice in the same transaction and this
   * command runs inside it, so a query for it here would be a read of a row nobody has committed.
   * Null for a receipt, because the invoice went out with the confirmation (`TP-45`'s second
   * criterion).
   */
  invoiceNumber: string | null;
}

/**
 * The email a customer gets when money lands on their booking — `TP-53`'s first criterion.
 *
 * **One email per event, never two.** A deposit both confirms the booking and is a payment, and
 * sending a confirmation *and* a receipt for the same click is worse than sending neither: the
 * confirmation already states what was paid and what is left. So the deposit gets the
 * confirmation, and every later payment gets a receipt.
 *
 * **It is written inside the caller's transaction, and no event is published.** This is `D36`'s
 * outbox doing exactly what it is for. `domain-event.ts` named `TP-53` as `BookingConfirmed`'s
 * first consumer, and building it that way would have been wrong: pg-boss delivers **at least
 * once**, so a redelivered event writes a second outbox row and the customer gets their
 * confirmation twice, and `outbox_messages` has no unique key that could stop it — `NotifyCommand`
 * says in its own comment that whether a message is owed is the caller's question. Here the
 * caller already has the answer: `ApplyPaymentEventCommand`'s transaction is guarded by
 * `payment_events.provider_event_id`, so a repeated webhook writes nothing at all. Confirmed
 * exactly once, mailed exactly once, in one commit.
 *
 * An event is still the right shape where **another module** has to act — the voucher release and
 * the waitlist offer both read `BookingCancelled` — because those owners cannot be called from
 * here. Email is not one of those: this module owns every fact the message carries.
 */
@Injectable()
export class SendPaymentEmailCommand {
  constructor(
    private readonly notify: NotifyCommand,
    private readonly config: ConfigService,
  ) {}

  async run(tx: PrismaTransaction, payment: PaymentApplied): Promise<void> {
    const booking = await tx.booking.findUniqueOrThrow({
      where: { id: payment.bookingId },
      select: {
        ref: true,
        startDate: true,
        currency: true,
        totalMinor: true,
        paidMinor: true,
        balanceDueOn: true,
        customer: { select: { firstName: true, email: true, locale: true } },
        programme: { select: { title: true } },
      },
    });

    const recipient = { email: booking.customer.email, locale: booking.customer.locale };
    const subject = { kind: 'booking', id: payment.bookingId } as const;
    const balanceMinor = Math.max(booking.totalMinor - booking.paidMinor, 0);

    // Only while something is owed. A date on a settled booking reads as a bill.
    const balanceDueOn = balanceMinor > 0 ? day(booking.balanceDueOn) : null;
    const tripUrl = tripLink(this.config.publicAppUrl, booking.ref);

    if (payment.confirmedNow) {
      await this.notify.run(
        tx,
        { recipient, subject },
        {
          template: 'booking_confirmed',
          payload: {
            reference: booking.ref,
            firstName: booking.customer.firstName,
            programme: translatedOf(booking.programme.title),
            startDate: day(booking.startDate) ?? '',
            currency: booking.currency,
            totalMinor: booking.totalMinor,
            paidMinor: booking.paidMinor,
            balanceMinor,
            balanceDueOn,
            tripUrl,
            invoiceNumber: payment.invoiceNumber,
          },
        },
      );

      return;
    }

    await this.notify.run(
      tx,
      { recipient, subject },
      {
        template: 'payment_receipt',
        payload: {
          reference: booking.ref,
          firstName: booking.customer.firstName,
          currency: booking.currency,
          amountMinor: payment.amountMinor,
          // The day it was received, in Cairo (`D12`). `toISOString()` would date a payment taken
          // between midnight and 02:00 Cairo to the day before, which is the exact mistake
          // `TP-36` made with `balanceDueOn` and the reason `cairoDay` exists.
          paidOn: cairoDay(),
          balanceMinor,
          balanceDueOn,
          tripUrl,
        },
      },
    );
  }
}

/** A `date` column as the `YYYY-MM-DD` a template reads, or null when there is none. */
function day(value: Date | null): string | null {
  return value === null ? null : value.toISOString().slice(0, 10);
}
