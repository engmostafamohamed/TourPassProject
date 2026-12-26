import { Inject, Injectable } from '@nestjs/common';
import { DomainError } from '@tourpass/shared';

import { PrismaService } from '../../../../platform/database/prisma.service.js';
import { assertBookingMove } from '../../../booking/index.js';
import {
  acceptsPayment,
  amountFor,
  needsAccount,
  type PayableChoice,
  type PayableProblem,
} from '../../domain/payable.js';
import { PAYMENT_GATEWAY, type PaymentGateway } from '../ports.js';

export interface StartPayment {
  /** The booking's human reference, `TP-EG11-3201`. */
  ref: string;
  choice: PayableChoice;
  /**
   * The signed-in customer, when one is asking.
   *
   * Given, it becomes **part of the lookup** rather than a check afterwards (`D55`), so somebody
   * else's reference has nothing to return; and it is what allows a balance at all (`D58`).
   * Absent, this is the website's anonymous checkout and only a first payment may be made.
   *
   * It is read from the session actor by the controller and never from the request body: a
   * reference and a customer id both coming from the client is one request away from being
   * somebody else's booking.
   */
  customerId?: string;
  /** Where the provider POSTs the result, and where the visitor's browser lands. */
  notificationUrl: string;
  returnUrl: string;
}

export interface StartedPayment {
  /** Where to send the visitor. */
  checkoutUrl: string;
  amountMinor: number;
  currency: string;
  kind: string;
  /** Our reference for this attempt, which the callback carries back. */
  reference: string;
}

/**
 * Starts a payment: a `Payment` row, and somewhere for the visitor to pay.
 *
 * **Every figure is this side's.** The body says *deposit* or *full* and nothing else; what
 * that comes to is read from the booking's own snapshot (`D7`). A request that carried an
 * amount would be a checkout anybody could name their own price at.
 *
 * The booking moves `held → pending_payment` here, which is the only move the state machine
 * allows out of `held` besides cancelling. It does **not** become `confirmed`: only a payment
 * event does that (`D31 §2`), and `TP-101` is what receives one.
 *
 * Each attempt is its own `Payment` row. A declined card does not un-ask for the money — the
 * four bookings in the seed with a failed payment all sit in `pending_payment` — so a retry
 * creates a new row rather than reviving a dead one, and the history of what was tried survives.
 */
@Injectable()
export class CreatePaymentIntentCommand {
  constructor(
    private readonly prisma: PrismaService,
    @Inject(PAYMENT_GATEWAY) private readonly gateway: PaymentGateway,
  ) {}

  async run(request: StartPayment): Promise<StartedPayment> {
    // `findFirst` with both, never a read followed by a comparison (`D55`): a `where` clause
    // cannot be half-written, and a comparison can be forgotten. With no customer this is the
    // anonymous checkout and the reference is the whole of the lookup.
    const booking = await this.prisma.booking.findFirst({
      where:
        request.customerId === undefined
          ? { ref: request.ref }
          : { ref: request.ref, customerId: request.customerId },
      select: {
        id: true,
        status: true,
        totalMinor: true,
        paidMinor: true,
        currency: true,
        customerId: true,
        policySnapshot: true,
        programme: { select: { title: true } },
        customer: { select: { firstName: true, lastName: true, email: true, phone: true } },
      },
    });

    if (!booking) throw new DomainError('NOT_FOUND', 'No booking with that reference.', { ref: request.ref });

    // **A cancelled booking takes no more money**, and until `TP-50` nothing checked: the status
    // was read only to decide the `held → pending_payment` move below, so a booking `UC-J01` had
    // already cancelled would have been handed a working checkout page and charged for seats it
    // no longer holds.
    if (!acceptsPayment(booking.status)) {
      throw new DomainError('BOOKING_STATE_INVALID', messageFor('booking_not_payable'), {
        ref: request.ref,
        problem: 'booking_not_payable',
        status: booking.status,
      });
    }

    // The deposit percentage as it was *agreed*, not as the programme reads today — the whole
    // point of `policySnapshot` (`TP-41`, criterion 3).
    const policy = booking.policySnapshot as { depositPct?: unknown };
    const depositPct = typeof policy.depositPct === 'number' ? policy.depositPct : 20;

    const payable = amountFor(
      { totalMinor: booking.totalMinor, paidMinor: booking.paidMinor, depositPct },
      request.choice,
    );

    if ('problem' in payable) {
      throw new DomainError('BOOKING_STATE_INVALID', messageFor(payable.problem), {
        ref: request.ref,
        problem: payable.problem,
      });
    }

    // **A balance is paid from the account that owes it** (`D58`). This reveals nothing a caller
    // could not already learn: asking for a *deposit* on the same booking has answered
    // `deposit_already_paid` since `TP-45`, which says the same thing in the same place.
    if (needsAccount(payable.kind) && request.customerId === undefined) {
      throw new DomainError('BOOKING_STATE_INVALID', messageFor('balance_needs_account'), {
        ref: request.ref,
        problem: 'balance_needs_account',
      });
    }

    // Unique and ours: it goes to the provider as the reference and comes back on the callback,
    // which is how `TP-101` finds this row without trusting anything the provider made up.
    const reference = `${request.ref}-${Date.now().toString(36)}`;

    const payment = await this.prisma.payment.create({
      data: {
        bookingId: booking.id,
        customerId: booking.customerId,
        kind: payable.kind,
        method: 'card',
        status: 'pending',
        amountMinor: payable.amountMinor,
        currency: booking.currency,
        provider: this.gateway.name,
        idempotencyKey: reference,
      },
      select: { id: true },
    });

    const title = (booking.programme.title as { en?: string }).en ?? 'TourPass booking';

    let intent;
    try {
      intent = await this.gateway.createIntent({
        reference,
        amount: { amountMinor: payable.amountMinor, currency: booking.currency },
        payer: {
          firstName: booking.customer.firstName,
          lastName: booking.customer.lastName,
          email: booking.customer.email,
          phone: booking.customer.phone ?? '',
        },
        lines: [{ name: `${title} — ${payable.kind}`, amountMinor: payable.amountMinor, quantity: 1 }],
        notificationUrl: request.notificationUrl,
        returnUrl: request.returnUrl,
      });
    } catch (error) {
      // The provider refused or did not answer. The row is marked failed rather than left
      // `pending` for ever — an expiry job would otherwise have to guess what happened, and a
      // customer looking at their booking would see a payment that never resolves.
      await this.prisma.payment.update({ where: { id: payment.id }, data: { status: 'failed' } });
      throw error;
    }

    await this.prisma.payment.update({
      where: { id: payment.id },
      data: { providerRef: intent.providerRef, expiresAt: intent.expiresAt },
    });

    // Last, and only once there is somewhere to pay. Moving the booking first would leave it
    // `pending_payment` with no payment to be pending on if the provider refused.
    if (booking.status === 'held') {
      assertBookingMove('held', 'pending_payment');
      await this.prisma.booking.update({
        where: { id: booking.id },
        data: { status: 'pending_payment' },
      });
    }

    return {
      checkoutUrl: intent.checkoutUrl,
      amountMinor: payable.amountMinor,
      currency: booking.currency,
      kind: payable.kind,
      reference,
    };
  }
}

function messageFor(problem: PayableProblem): string {
  if (problem === 'nothing_left_to_pay') return 'That booking is paid in full.';
  if (problem === 'balance_needs_account') {
    return 'Sign in to your TourPass account to pay the balance on that booking.';
  }
  if (problem === 'booking_not_payable') return 'That booking is no longer taking payments.';

  return 'The deposit on that booking has already been paid — the rest is the balance.';
}
