import { Injectable } from '@nestjs/common';
import { DomainError } from '@tourpass/shared';

import { PrismaService } from '../../../../platform/database/prisma.service.js';

/** What a booking's payment looks like from outside. Nothing a stranger could not already see. */
export interface BookingPaymentStatus {
  ref: string;
  /** `held`, `pending_payment`, `confirmed`… */
  status: string;
  paymentStatus: string;
  totalMinor: number;
  paidMinor: number;
  outstandingMinor: number;
  currency: string;
  /** What the last attempt did, or null when nothing has been tried. */
  lastAttempt: string | null;
}

/**
 * What happened to the payment on a booking.
 *
 * The return page asks this. A visitor comes back from Paymob and **the browser's own redirect
 * is not evidence** — Paymob's documentation says so outright: *"Don't use the transaction
 * response callback to update your order status."* Anybody can call that URL with anything. So
 * the page shows what the webhook has already made true, and polls until it is.
 *
 * It answers from the booking's reference alone, with no session. That is a judgement worth
 * stating: a reference is four letters and four digits, and guessing one gets you a trip's
 * total and whether it is paid. Nothing here identifies a person — no name, no email, no phone,
 * no itinerary — and a visitor who has not made an account has nothing else to ask with.
 * `TP-49` gives a signed-in customer the fuller view.
 */
@Injectable()
export class PaymentStatusQuery {
  constructor(private readonly prisma: PrismaService) {}

  async run(ref: string): Promise<BookingPaymentStatus> {
    const booking = await this.prisma.booking.findUnique({
      where: { ref },
      select: {
        ref: true,
        status: true,
        paymentStatus: true,
        totalMinor: true,
        paidMinor: true,
        currency: true,
        payments: { orderBy: { createdAt: 'desc' }, take: 1, select: { status: true } },
      },
    });

    if (!booking) throw new DomainError('NOT_FOUND', 'No booking with that reference.', { ref });

    return {
      ref: booking.ref,
      status: booking.status,
      paymentStatus: booking.paymentStatus,
      totalMinor: booking.totalMinor,
      paidMinor: booking.paidMinor,
      outstandingMinor: Math.max(booking.totalMinor - booking.paidMinor, 0),
      currency: booking.currency,
      lastAttempt: booking.payments[0]?.status ?? null,
    };
  }
}
