import { Injectable } from '@nestjs/common';

import { PinoLogger } from '../../../platform/logger/pino.logger.js';
import { Job } from '../../../platform/jobs/job.decorator.js';
import { SignInAttemptsService } from '../application/sign-in-attempts.service.js';

/**
 * Deletes the failed sign-in attempts that are older than the window that counts them.
 *
 * `D19`'s own follow-up, left open by `TP-93` because nothing ran a job. The window is fifteen
 * minutes and `SignInAttemptsService` counts only inside it, so an old row has never locked
 * anybody out — but the table gains a row for every mistyped password on the site, which is a
 * row per customer per bad day, for ever.
 *
 * **There is a privacy reason as well as a size one.** The rows hold a hash of an address that
 * somebody typed into a public form, whether or not they have an account here (Law 151 of 2020).
 * Keeping them past the window they are read in is keeping personal data for no purpose.
 */
@Injectable()
export class ExpireSignInAttemptsJob {
  constructor(
    private readonly attempts: SignInAttemptsService,
    private readonly logger: PinoLogger,
  ) {}

  /** Hourly, ten minutes past, so the three sweeps never run together. */
  @Job('expire-sign-in-attempts', { cron: '10 * * * *' })
  async run(): Promise<void> {
    const deleted = await this.attempts.deleteExpired();
    this.logger.log(`Deleted ${String(deleted)} expired sign-in attempts`, 'Sweep');
  }
}
