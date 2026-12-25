import { Injectable } from '@nestjs/common';

import { Job } from '../../../platform/jobs/job.decorator.js';
import { PinoLogger } from '../../../platform/logger/pino.logger.js';
import { SubmitInvoicesCommand } from '../application/commands/submit-invoices.command.js';

/**
 * Hands the invoices nobody has submitted yet to the port, every five minutes.
 *
 * **Load-bearing**, so it is in `SCHEDULED_QUEUES` and not with the sweeps: nothing compensates
 * for it. A sweep that never runs leaves a table growing, and the window it tidies is enforced by
 * the query that reads it anyway; if this never runs, invoices pile up unsubmitted and — the day
 * `D11` turns out to apply — unreported to an authority that expects them.
 *
 * Five minutes rather than every minute. With the no-op adapter of launch there is nothing
 * waiting on the other end, and the day there is, an authority that measures its deadline in days
 * does not need to be asked sixty times an hour.
 */
@Injectable()
export class SubmitInvoicesJob {
  constructor(
    private readonly submit: SubmitInvoicesCommand,
    private readonly logger: PinoLogger,
  ) {}

  @Job('submit-invoices', { cron: '*/5 * * * *' })
  async run(now: Date = new Date()): Promise<void> {
    const report = await this.submit.run(now);

    // Silent when there was nothing to submit, which is most runs. A log line every five minutes
    // is a log nobody reads, and this one has to be readable on the day something is wrong.
    if (report.submitted === 0 && report.failed === 0) return;

    this.logger.log(
      `Invoices: submitted ${String(report.submitted)}, failed ${String(report.failed)}`,
      'Invoices',
    );
  }
}
