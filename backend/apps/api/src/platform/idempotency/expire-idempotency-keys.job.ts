import { Injectable } from '@nestjs/common';

import { Job } from '../jobs/job.decorator.js';
import { PinoLogger } from '../logger/pino.logger.js';
import { IdempotencyService } from './idempotency.service.js';

/**
 * Deletes the idempotency keys whose twenty-four hours are up.
 *
 * `TP-93` made the window mean something by clearing a key's own expired row on the way in, and
 * said the sweep for the rest was this task's. The rest is nearly all of them: almost no request
 * is ever retried, so almost every key is written once, read never, and would sit there for ever.
 */
@Injectable()
export class ExpireIdempotencyKeysJob {
  constructor(
    private readonly keys: IdempotencyService,
    private readonly logger: PinoLogger,
  ) {}

  /**
   * Hourly, not daily. A key lives twenty-four hours, so an hourly sweep deletes one hour of
   * bookings at a time; a daily one would delete a day of them in a single statement, on a table
   * that the booking path writes to while holding seats.
   */
  @Job('expire-idempotency-keys', { cron: '40 * * * *' })
  async run(): Promise<void> {
    const deleted = await this.keys.deleteExpired();
    this.logger.log(`Deleted ${String(deleted)} expired idempotency keys`, 'Sweep');
  }
}
