import { Injectable } from '@nestjs/common';

import { PrismaService } from '../../../../platform/database/prisma.service.js';

/**
 * Lapses the offers nobody used, so their seats pass to the next party (`UC-J03`, criterion 2).
 *
 * **It is not a sweep.** Nothing compensates for it: `seatsLeft` ignores an offer whose
 * `offer_expires_at` has passed, so the seats really are back on sale the moment the clock
 * turns — but the entry sits at `offered` for ever, and `OfferWaitlistSeatsCommand` only ever
 * looks at `waiting` rows. Without this, a seat freed by a lapsed offer is offered to nobody
 * again, which is exactly the half of the criterion that says *"and the next person is
 * offered"*.
 *
 * `expired` and not back to `waiting`. They had their day, and reviving them would put the same
 * party at the front of the queue again and again while everybody behind them waited — and
 * `alreadyWaiting` already treats `expired` as somebody who stopped waiting, so they can ask
 * again from the site whenever they like (`TP-47`).
 *
 * The token goes with it. A capability that can no longer be used should not be sitting in a
 * database column.
 */
@Injectable()
export class ExpireWaitlistOffersCommand {
  constructor(private readonly prisma: PrismaService) {}

  /** How many offers lapsed. */
  async run(now: Date): Promise<number> {
    const lapsed = await this.prisma.waitlistEntry.updateMany({
      where: { status: 'offered', offerExpiresAt: { lte: now } },
      data: { status: 'expired', offerTokenHash: null },
    });

    return lapsed.count;
  }
}
