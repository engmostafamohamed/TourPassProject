import { Injectable } from '@nestjs/common';
import { cairoDay, cairoDayStart } from '@tourpass/shared';

import { Job } from '../../../platform/jobs/job.decorator.js';
import { PinoLogger } from '../../../platform/logger/pino.logger.js';
import { ReconcilePaymentCommand } from '../application/commands/reconcile-payment.command.js';
import { StalePaymentsQuery } from '../application/queries/stale-payments.query.js';

/**
 * Asks the provider about every payment it never answered for — `UC-J05` (`TP-80`).
 *
 * ## Why it exists at all, when `expire-holds` already asks
 *
 * `expire-holds` asks about a booking whose **hold** is lapsing, and only then. A payment on a
 * booking that was confirmed some other way, or whose hold was already cleared, or that never
 * had one, is asked about by nothing — it sits `pending` for ever while the money may well have
 * been taken. This is the sweep that catches those: *"given yesterday's payments, the job
 * compares them with Paymob records."*
 *
 * ## `SCHEDULED_QUEUES`, not `SWEEP_QUEUES`, and the distinction is load-bearing
 *
 * A sweep deletes rows whose window the reading query already enforces, so a missed run
 * compensates itself. **Nothing else reconciles a payment.** If this does not run, money stays
 * lost — which is the user story in its own words.
 *
 * ## The day boundary is Cairo's, and that is a choice
 *
 * `cairoDayStart(cairoDay(now))` is the start of today in Egypt, so *"yesterday's"* means a day
 * that has actually ended where the business is. Reading it off a UTC date would make the job
 * disagree with every report and every invoice, which are Cairo days (`D12`) — and building the
 * boundary with `toISOString()` would be wrong for the first two hours of every Cairo day, a
 * fault this project has now found twice, once in `balanceDueOn` (`TP-36`) and once in a test
 * that was green for twenty-two hours a day (`TP-51`).
 *
 * The cron is **UTC** like every other schedule here: pg-boss parses with
 * `{ tz: timezone || 'UTC' }`, so `D12` holds with no `tz` passed anywhere. 02:50 UTC is early
 * morning in Cairo and safely after midnight there in either half of the year, so the day it
 * calls yesterday is never today.
 *
 * ## One booking at a time, and an unanswerable provider is not a difference
 *
 * `unknown` means *try again next run*, never *flag it*. `Reconciliation` has three members
 * instead of being a boolean precisely so this job cannot confuse "the provider says nobody
 * paid" with "the provider did not answer" — and a flag raised for the second would send Finance
 * after a payment that is perfectly fine.
 */
@Injectable()
export class ReconcilePaymentsJob {
  constructor(
    private readonly stale: StalePaymentsQuery,
    private readonly reconcile: ReconcilePaymentCommand,
    private readonly logger: PinoLogger,
  ) {}

  /**
   * @param now Defaults so pg-boss can call it with no payload. **The default is load-bearing**:
   *   pg-boss stores `data: null` for a scheduled job and `JobRunner` passes `?? undefined` so
   *   that this applies — one character whose absence silently killed `expire-quotes` on both
   *   nights it ever ran (`TP-103`).
   */
  @Job('reconcile-payments', { cron: '50 2 * * *' })
  async run(now: Date = new Date()): Promise<void> {
    const dayStart = cairoDayStart(cairoDay(now));
    const stale = await this.stale.run(dayStart);
    if (stale.length === 0) return;

    const counted = { paid: 0, unpaid: 0, unknown: 0, failed: 0 };

    for (const payment of stale) {
      try {
        const answer = await this.reconcile.run(payment.bookingId);
        counted[answer] += 1;

        if (answer === 'paid') {
          this.logger.warn(
            `Booking ${payment.ref} had been paid since ${payment.since.toISOString()} and no ` +
              'webhook ever arrived. It is confirmed now.',
            'ReconcilePayments',
          );
        }
      } catch (error) {
        // Per booking, on purpose. One row that cannot be reconciled must not stop the rest:
        // nothing is lost by leaving it — it stays `pending` and tomorrow's run tries again —
        // while stopping costs every booking behind it in the list.
        counted.failed += 1;
        this.logger.error(
          `Could not reconcile booking ${payment.ref}: ${messageOf(error)}`,
          stackOf(error),
          'ReconcilePayments',
        );
      }
    }

    this.logger.log(
      `Payments unanswered before ${dayStart.toISOString()}: ${String(stale.length)} bookings — ` +
        `${String(counted.paid)} had been paid, ${String(counted.unpaid)} had not, ` +
        `${String(counted.unknown)} could not be asked, ${String(counted.failed)} failed`,
      'ReconcilePayments',
    );
  }
}

const messageOf = (error: unknown): string =>
  error instanceof Error ? error.message : JSON.stringify(error);

const stackOf = (error: unknown): string | undefined => (error instanceof Error ? error.stack : undefined);
