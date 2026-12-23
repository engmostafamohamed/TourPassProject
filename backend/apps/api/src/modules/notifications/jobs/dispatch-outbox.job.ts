import { Injectable } from '@nestjs/common';

import { Job } from '../../../platform/jobs/job.decorator.js';
import { PinoLogger } from '../../../platform/logger/pino.logger.js';
import { DispatchOutboxCommand } from '../application/commands/dispatch-outbox.command.js';

/**
 * Sends whatever is waiting in the outbox, every minute.
 *
 * **Load-bearing**, so it is in `SCHEDULED_QUEUES` and not with the sweeps: nothing compensates
 * for it. If a sweep never runs a table grows, and the window it tidies is enforced by the query
 * that reads it anyway; if this never runs, every customer who books hears nothing at all.
 *
 * **A minute's delay is deliberate, and it is the price of the outbox.** The alternative is to
 * enqueue a job from inside the writing transaction, the way `EventBus` publishes — which would
 * shave off the wait and add a second thing that can disagree with the row. A confirmation that
 * arrives a minute after the payment page says "confirmed" is normal; one that arrives never,
 * because the enqueue and the row went different ways, is the failure this whole design exists
 * to prevent. The claim query is a single indexed statement, so asking 1,440 times a day costs
 * nothing worth saving.
 */
@Injectable()
export class DispatchOutboxJob {
  constructor(
    private readonly dispatch: DispatchOutboxCommand,
    private readonly logger: PinoLogger,
  ) {}

  @Job('dispatch-outbox', { cron: '* * * * *' })
  async run(now: Date = new Date()): Promise<void> {
    const report = await this.dispatch.run(now);

    // Silent when there is nothing to do, which is most minutes. A log line every minute is a log
    // nobody reads, and this one has to be readable on the day something is wrong.
    if (report.skipped) return;
    if (report.claimed === 0) return;

    this.logger.log(
      `Outbox: ${String(report.claimed)} claimed — sent ${String(report.sent)}, failed ${String(report.failed)}`,
      'Outbox',
    );
  }
}
