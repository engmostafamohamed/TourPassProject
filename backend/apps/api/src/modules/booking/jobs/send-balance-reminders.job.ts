import { Injectable } from '@nestjs/common';

import { Job } from '../../../platform/jobs/job.decorator.js';
import { PinoLogger } from '../../../platform/logger/pino.logger.js';
import { SendBalanceRemindersCommand } from '../application/commands/send-balance-reminders.command.js';

/**
 * Tells a customer their balance is due — `UC-B14`'s second criterion (`TP-53`).
 *
 * **Daily, and only daily.** Both reminders are decided from calendar days, so a second run in
 * the same day can only find what the first one already sent and be refused by the unique key.
 * 05:40 UTC is 07:40 in Cairo: the message is in the inbox before the working day rather than at
 * three in the morning, and it is deliberately not on the hour.
 *
 * It is **load-bearing**, so it belongs in `SCHEDULED_QUEUES` rather than among the sweeps: if it
 * does not run, nobody is reminded and the balance quietly goes unpaid until a human notices a
 * trip leaving with money outstanding. Nothing else compensates, the way a reading query
 * compensates for the session and quote sweeps. `worker.module.spec.ts` asserts it has a handler.
 *
 * It sends nothing itself. Each reminder is a row in the outbox, which `dispatch-outbox` sends
 * within the minute — so a mail provider having a bad morning delays a reminder instead of
 * losing it, and this job's own run is over in one pass.
 */
@Injectable()
export class SendBalanceRemindersJob {
  constructor(
    private readonly reminders: SendBalanceRemindersCommand,
    private readonly logger: PinoLogger,
  ) {}

  @Job('send-balance-reminders', { cron: '40 5 * * *' })
  async run(): Promise<void> {
    const report = await this.reminders.run();

    // Logged every run, the empty one included: most days there is nothing due, and "0 of 0" from
    // a job that ran is a different fact from silence.
    this.logger.log(
      `Balance reminders: ${String(report.considered)} bookings read — ` +
        `${String(report.soon)} due soon, ${String(report.due)} due now, ` +
        `${String(report.alreadySent)} already reminded`,
      'BalanceReminders',
    );
  }
}
