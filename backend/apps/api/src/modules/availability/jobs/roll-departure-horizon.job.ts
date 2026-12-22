import { Injectable } from '@nestjs/common';

import { Job } from '../../../platform/jobs/job.decorator.js';
import { PinoLogger } from '../../../platform/logger/pino.logger.js';
import { GenerateDeparturesCommand } from '../application/commands/generate-departures.command.js';

/**
 * Keeps the far end of the booking calendar filled (`TP-97`).
 *
 * **This is the job the stored-departure design always needed and never had.** The horizon is a
 * rolling window: `scheduledDates` counts forward from today, so every programme loses a date
 * off the far end each midnight and gains nothing. `pnpm db:seed` was the only thing that had
 * ever created a `Departure`, which is fine on a developer's machine and runs a live catalogue
 * dry — a package programme seeded today offers its last date 180 days from now and nothing at
 * all the day after.
 *
 * It fails quietly in the worst way: the list of dates simply gets shorter, and a programme with
 * no dates looks exactly like one that is fully booked. There is no error, no empty state and
 * nothing in a log.
 *
 * **Daily, not hourly.** The window moves one day at a time, so running more often creates
 * nothing and reads the whole catalogue for it. 02:10 UTC is a quiet hour in Cairo (04:10 local)
 * and is deliberately not on the hour, where every other scheduler in the world starts.
 *
 * It is load-bearing — nothing compensates for it the way a query compensates for a sweep —
 * which is why it is in `SCHEDULED_QUEUES` and not `SWEEP_QUEUES`, and why
 * `worker.module.spec.ts` asserts it has a handler.
 */
@Injectable()
export class RollDepartureHorizonJob {
  constructor(
    private readonly generate: GenerateDeparturesCommand,
    private readonly logger: PinoLogger,
  ) {}

  @Job('roll-departure-horizon', { cron: '10 2 * * *' })
  async run(): Promise<void> {
    const result = await this.generate.run();

    // Logged every run, including the one that creates nothing: "0 new dates" from a job that
    // ran is a different fact from silence, and silence is what this job exists to end.
    this.logger.log(
      `Departure horizon: ${String(result.programmesRead)} programmes read, ` +
        `${String(result.created)} new dates`,
      'RollDepartureHorizon',
    );
  }
}
