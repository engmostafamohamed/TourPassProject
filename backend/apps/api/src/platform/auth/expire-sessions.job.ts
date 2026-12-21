import { Injectable } from '@nestjs/common';

import { Job } from '../jobs/job.decorator.js';
import { PinoLogger } from '../logger/pino.logger.js';
import { SessionService } from './session.service.js';

/**
 * Deletes the session rows nobody can use any more.
 *
 * `D13` chose database sessions so that any instance serves any request and a deploy signs
 * nobody out, and it pairs that choice with this job in the same sentence: without it the two
 * session tables grow for the life of the product, one row per sign-in, for ever.
 *
 * **It is tidiness, not security.** An expired row has never been honoured — `SessionService`
 * reads `expiresAt` on every request — so nothing is unlocked by a sweep that is late or has
 * never run. That is why the product has been correct without it since `TP-95`.
 */
@Injectable()
export class ExpireSessionsJob {
  constructor(
    private readonly sessions: SessionService,
    private readonly logger: PinoLogger,
  ) {}

  /**
   * Once a day is enough for rows nothing reads, and 03:20 UTC is 05:20 in Cairo — the quietest
   * hour there is for a business that sells day trips. The three sweeps are twenty minutes
   * apart so they are never deleting at the same moment.
   */
  @Job('expire-sessions', { cron: '20 3 * * *' })
  async run(): Promise<void> {
    const deleted = await this.sessions.deleteExpired();
    this.logger.log(`Deleted ${String(deleted)} expired or long-revoked sessions`, 'Sweep');
  }
}
