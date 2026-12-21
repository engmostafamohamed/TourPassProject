import { Injectable } from '@nestjs/common';

import { PrismaService } from '../../../platform/database/prisma.service.js';
import { Job } from '../../../platform/jobs/job.decorator.js';
import { PinoLogger } from '../../../platform/logger/pino.logger.js';

/**
 * How long a quote is kept after it stops standing.
 *
 * A week, which is much longer than the thirty minutes it is honoured for, and deliberately so.
 * `AgreedQuoteQuery` answers `QUOTE_EXPIRED` for a quote that has run out and `NOT_FOUND` for one
 * that was never written — two different things to tell a visitor — and deleting an expired row
 * promptly would turn the first into the second a few minutes later. A week also means somebody
 * answering "I was quoted $100 and charged $120" can read what was actually shown.
 */
const KEEP_DAYS = 7;

/**
 * Deletes the quotes nobody will ask about again.
 *
 * **Not load-bearing**, like the other sweeps: the expiry is enforced by the query that reads a
 * quote, so the product is correct whether or not this ever runs. What it buys is a table that
 * does not grow for the life of the product — and this one would grow fastest of all, because a
 * row is written every time somebody reaches the last step of the booking form and most of them
 * do not book.
 */
@Injectable()
export class ExpireQuotesJob {
  constructor(
    private readonly prisma: PrismaService,
    private readonly logger: PinoLogger,
  ) {}

  /**
   * Daily rather than hourly. The rows are read by nothing once they are a week old, so there is
   * no window to keep tight — and unlike the idempotency sweep this deletes by `createdAt`, so an
   * hourly run would take the same lock twenty-four times to do one day's work.
   */
  @Job('expire-quotes', { cron: '20 3 * * *' })
  async run(now: Date = new Date()): Promise<void> {
    const { count } = await this.prisma.storedQuote.deleteMany({
      where: { createdAt: { lt: new Date(now.getTime() - KEEP_DAYS * 86_400_000) } },
    });

    this.logger.log(`Deleted ${String(count)} stored quotes older than ${String(KEEP_DAYS)} days`, 'Sweep');
  }
}
