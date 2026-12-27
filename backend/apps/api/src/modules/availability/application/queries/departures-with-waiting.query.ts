import { Injectable } from '@nestjs/common';

import { PrismaService } from '../../../../platform/database/prisma.service.js';
import { isBookable, scheduleFrom, startOfUtcDay } from '../../domain/schedule.js';

/**
 * The departures that have a seat going begging and somebody waiting for it (`UC-J03`).
 *
 * Deliberately a **sweep over the data rather than a reaction to an event.** The sequence diagram
 * draws `BookingCancelled` arriving at the worker, and that would catch the commonest case — but
 * not all of them. Criterion 2 needs a periodic pass anyway, to lapse an offer nobody used and
 * hand its seats on; and seats come free in ways that publish no event at all, such as a manager
 * raising a departure's seat count (`UC-S04`, unbuilt). One pass that asks the database what is
 * true is shorter than an event handler plus a sweep, and — the reason that matters — it cannot
 * race with itself, whereas two things that both create offers can both offer the same seat.
 *
 * It filters as hard as it can in SQL and leaves only the cut-off to the caller's rules: whether
 * a date is still bookable depends on the programme's schedule and its blackouts, which live in
 * `isBookable` and cannot be expressed in a `where`.
 */
@Injectable()
export class FindDeparturesWithWaitingQuery {
  constructor(private readonly prisma: PrismaService) {}

  async run(now: Date): Promise<string[]> {
    const rows = await this.prisma.departure.findMany({
      where: {
        startDate: { gte: startOfUtcDay(now) },
        status: { not: 'closed' },
        // Somebody is waiting. An `offered` entry is not — they already have their answer — and
        // the seats it holds are subtracted where the offer is made, not here.
        waitlist: { some: { status: 'waiting' } },
      },
      select: {
        id: true,
        startDate: true,
        programme: {
          select: {
            type: { select: { code: true } },
            schedule: true,
            blackouts: { select: { fromDate: true, toDate: true } },
          },
        },
      },
      orderBy: { startDate: 'asc' },
    });

    return rows
      .filter((row) => {
        const schedule = scheduleFrom(row.programme.schedule, row.programme.type.code);

        // A date past its cut-off, inside a blackout or on a paused programme can be booked by
        // nobody, so offering it would email somebody a link to a form that refuses them — the
        // same reason `waitlistJoinProblem` will not let them join one (`TP-47`).
        return isBookable(schedule, row.programme.blackouts, row.startDate, now);
      })
      .map((row) => row.id);
  }
}
