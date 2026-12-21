import { Injectable } from '@nestjs/common';

import { PrismaService } from '../../../../platform/database/prisma.service.js';
import { HOLDABLE_STATUSES, seatsHeldBy, type HoldableStatus } from '../../domain/hold.js';

/** One booking whose hold has run out, with the little the job needs to deal with it. */
export interface LapsedHold {
  id: string;
  ref: string;
  status: HoldableStatus;
  /** Null for a programme whose dates are arranged by hand: there are no seats to give back. */
  departureId: string | null;
  /** What was taken from the departure, so exactly that much can go back (`seatsHeldBy`). */
  seats: number;
}

/**
 * The bookings whose seats should go back (`UC-J01`, `TP-76`).
 *
 * A **batch, oldest first**, not everything. Two reasons, and the second is the one that matters:
 * a run that tried to clear a backlog of ten thousand in one go would hold a transaction per
 * booking for minutes and retry the whole lot on any single failure, and the job runs again in
 * five minutes anyway. Oldest first means the backlog drains in the order the seats went, so a
 * date that has been blocked longest is freed first.
 *
 * It reads with no lock. The row is re-read inside `ExpireHoldCommand`'s own transaction before
 * anything is written, because the five seconds between this query and that write are long
 * enough for a traveller to pay.
 */
@Injectable()
export class FindLapsedHoldsQuery {
  /** Enough to clear a normal day's holds in one run, small enough to be a short transaction. */
  static readonly DEFAULT_BATCH = 50;

  constructor(private readonly prisma: PrismaService) {}

  async run(now: Date, batch: number = FindLapsedHoldsQuery.DEFAULT_BATCH): Promise<LapsedHold[]> {
    const rows = await this.prisma.booking.findMany({
      where: {
        status: { in: [...HOLDABLE_STATUSES] },
        // Not null, and already past. `isHoldExpired` says the same thing in a form a unit test
        // can read; this is the half of it PostgreSQL has to do, and `bookings(held_until)` is
        // indexed for exactly this query.
        heldUntil: { lte: now },
      },
      orderBy: { heldUntil: 'asc' },
      take: batch,
      select: { id: true, ref: true, status: true, departureId: true, adults: true, children: true },
    });

    return rows.map((row) => ({
      id: row.id,
      ref: row.ref,
      status: row.status as HoldableStatus,
      departureId: row.departureId,
      seats: seatsHeldBy(row),
    }));
  }
}
