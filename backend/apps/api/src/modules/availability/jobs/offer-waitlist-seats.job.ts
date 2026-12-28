import { Injectable } from '@nestjs/common';

import { Job } from '../../../platform/jobs/job.decorator.js';
import { PinoLogger } from '../../../platform/logger/pino.logger.js';
import { ExpireWaitlistOffersCommand } from '../application/commands/expire-waitlist-offers.command.js';
import { OfferWaitlistSeatsCommand } from '../application/commands/offer-waitlist-seats.command.js';
import { FindDeparturesWithWaitingQuery } from '../application/queries/departures-with-waiting.query.js';

/**
 * Fills freed seats from the waitlist (`UC-J03`, `TP-78`).
 *
 * ## Lapse, then offer — and the order is for the reader, not for the seats
 *
 * *"Given an offer is not used within 24 hours, then it expires and the next person is
 * offered"* is both halves of criterion 2 in one pass. Lapsing first is what makes the log read
 * in the order things happened and what guarantees no row is still sitting at `offered` when
 * anything downstream looks at it.
 *
 * **It is not what frees the seats, and this was measured rather than assumed.** Swapping the
 * two and offering first leaves all 20 integration tests green, because the hold is computed
 * from the clock and never from the status: `offeredSeatsOn` and `offeredSeatsFor` both ask for
 * `offer_expires_at > now()`, so a seat is back on sale the instant the deadline passes and not
 * when the sweep reaches the row. Removing the lapse altogether *does* turn two of them red —
 * the entry would sit at `offered` for ever, which blocks them rejoining the list (`TP-47`) and
 * tells the admin something false.
 *
 * ## It is scheduled work, not a sweep
 *
 * `SCHEDULED_QUEUES`, beside `expire-holds`. **Nothing compensates for it**: if it does not run,
 * a freed seat is offered to nobody and a lapsed offer holds its seats for ever — there is no
 * query that puts it right later, the way the reading query compensates for the session and
 * idempotency sweeps never running. So it belongs on the list somebody looks at first when
 * something is wrong, and `worker.module.spec.ts` asserts it has a handler.
 *
 * Every five minutes, the same as `expire-holds`, because the two are halves of one story: that
 * job is what frees most of the seats this one hands out.
 */
@Injectable()
export class OfferWaitlistSeatsJob {
  constructor(
    private readonly expireOffers: ExpireWaitlistOffersCommand,
    private readonly departures: FindDeparturesWithWaitingQuery,
    private readonly offerSeats: OfferWaitlistSeatsCommand,
    private readonly logger: PinoLogger,
  ) {}

  @Job('offer-waitlist-seats', { cron: '*/5 * * * *' })
  async run(): Promise<void> {
    // One clock for the whole pass, so a long run cannot lapse an offer that was still live when
    // it started, and every offer it makes gets the same deadline.
    const now = new Date();

    const lapsed = await this.expireOffers.run(now);
    const departures = await this.departures.run(now);

    if (lapsed === 0 && departures.length === 0) return;

    let offered = 0;
    let failed = 0;

    for (const departureId of departures) {
      try {
        offered += await this.offerSeats.run(departureId, now);
      } catch (error) {
        // Per departure, on purpose, the same as `ExpireHoldsJob`. One date that cannot be
        // offered must not stop the other forty-nine: their waiting parties have nothing wrong
        // with them, the entries stay `waiting`, and the next run tries again.
        failed += 1;
        this.logger.error(
          `Could not offer the freed seats on departure ${departureId}: ${messageOf(error)}`,
          stackOf(error),
          'OfferWaitlistSeats',
        );
      }
    }

    this.logger.log(
      `Waitlist: ${String(lapsed)} offers lapsed, ${String(departures.length)} departures with ` +
        `somebody waiting — offered ${String(offered)}, ${String(failed)} failed`,
      'OfferWaitlistSeats',
    );
  }
}

const messageOf = (error: unknown): string =>
  error instanceof Error ? error.message : JSON.stringify(error);

const stackOf = (error: unknown): string | undefined => (error instanceof Error ? error.stack : undefined);
