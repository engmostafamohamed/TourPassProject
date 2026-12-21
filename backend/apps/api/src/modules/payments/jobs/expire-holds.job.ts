import { Injectable } from '@nestjs/common';

import { ExpireHoldCommand, FindLapsedHoldsQuery } from '../../booking/index.js';
import { Job } from '../../../platform/jobs/job.decorator.js';
import { PinoLogger } from '../../../platform/logger/pino.logger.js';
import { ReconcilePaymentCommand } from '../application/commands/reconcile-payment.command.js';

/**
 * Puts back the seats of bookings nobody paid for (`UC-J01`, `TP-76`).
 *
 * **Why this file is in `payments` and not in `booking`.** It reads like a booking job, and it
 * would live there if it could. `PaymentsModule` imports `BookingModule` — a payment has to
 * confirm a booking — and `.dependency-cruiser.cjs` refuses a cycle, with the reason written in
 * the rule itself: *"If module A needs B and B needs A, one of them publishes an event instead
 * of calling back."* An event cannot be used here, because this job needs the **answer** before
 * it decides anything. So the orchestration goes in the module that is already allowed to see
 * both, and each half of the work stays in the module that owns its tables: the seats and the
 * cancellation in `booking`, the provider and the payment rows here.
 *
 * ## The order is the acceptance criterion
 *
 * *"Given a held booking past heldUntil, when the job runs every 5 minutes, then Paymob is
 * checked first."* Those are two calls in one loop, in that order, and nothing else about this
 * file matters as much. A missed webhook is not rare — a slow deploy, a dropped connection, an
 * expired certificate — and the booking it happened to is the one booking whose seats must
 * never be taken back.
 *
 * ## What it does with each answer
 *
 * | The provider says | What happens |
 * |---|---|
 * | it was paid | the payment and the booking are recorded exactly as a webhook would have, and the hold is cleared with them |
 * | it was not | the seats go back and the booking is cancelled |
 * | nothing, or nothing readable | **the booking is left alone** and tried again in five minutes |
 *
 * The third row is the one to defend. A hold that outlives its time by a few minutes costs a
 * seat somebody else might have booked; a cancelled booking that was paid for costs a customer,
 * a refund and a conversation. They are not the same mistake, so they are not treated the same.
 */
@Injectable()
export class ExpireHoldsJob {
  constructor(
    private readonly lapsed: FindLapsedHoldsQuery,
    private readonly reconcile: ReconcilePaymentCommand,
    private readonly expire: ExpireHoldCommand,
    private readonly logger: PinoLogger,
  ) {}

  /** Every five minutes, as the criterion asks, in UTC like every other schedule (`D12`). */
  @Job('expire-holds', { cron: '*/5 * * * *' })
  async run(): Promise<void> {
    // One clock for the whole run. Every booking the query found satisfies it, so a long run
    // cannot expire something that only lapsed while it was working.
    const now = new Date();
    const holds = await this.lapsed.run(now);
    if (holds.length === 0) return;

    const counted = { expired: 0, confirmed: 0, waiting: 0, moved: 0, failed: 0 };

    for (const hold of holds) {
      try {
        const money = await this.reconcile.run(hold.id);

        if (money === 'paid') {
          counted.confirmed += 1;
          continue;
        }

        if (money === 'unknown') {
          counted.waiting += 1;
          continue;
        }

        // `moved` is a booking that stopped being expirable between the query and now — somebody
        // paid, or cancelled it themselves. An ordinary outcome, not a failure.
        const outcome = await this.expire.run(hold.id, now);
        if (outcome === 'expired') counted.expired += 1;
        else counted.moved += 1;
      } catch (error) {
        // Per booking, on purpose. One row that cannot be expired must not stop the other
        // forty-nine: their seats are the thing this job exists to free, and the cost of
        // stopping is paid by bookings that have nothing wrong with them. The row stays lapsed,
        // so nothing is lost and the next run tries it again.
        counted.failed += 1;
        this.logger.error(
          `Could not expire the hold on booking ${hold.ref}: ${messageOf(error)}`,
          stackOf(error),
          'ExpireHolds',
        );
      }
    }

    this.logger.log(
      `Holds past their time: ${String(holds.length)} — released ${String(counted.expired)}, ` +
        `confirmed ${String(counted.confirmed)} the provider had taken payment for, ` +
        `left ${String(counted.waiting)} to ask again, ${String(counted.moved)} already moved, ` +
        `${String(counted.failed)} failed`,
      'ExpireHolds',
    );
  }
}

const messageOf = (error: unknown): string =>
  error instanceof Error ? error.message : JSON.stringify(error);

const stackOf = (error: unknown): string | undefined => (error instanceof Error ? error.stack : undefined);
