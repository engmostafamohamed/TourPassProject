import { Injectable } from '@nestjs/common';

import { PrismaService } from '../../../../platform/database/prisma.service.js';
import { scheduleFrom, scheduledDates, startOfUtcDay, type Blackout } from '../../domain/schedule.js';

/** What one run did, so the job can say it in one line and a test can assert it. */
export interface DeparturesGenerated {
  programmesRead: number;
  /** Dates the schedules call for that had no row yet. */
  created: number;
}

/**
 * Creates the `Departure` rows a schedule calls for and does not yet have.
 *
 * **The whole stored-departure design has been resting on the seed.** `TP-99` locks a row,
 * `TP-41` takes seats on one and `TP-76` gives them back, and the only thing that had ever
 * *made* one was `pnpm db:seed`. The horizon is a rolling window — `scheduledDates` counts
 * forward from today — so a package programme seeded on the 1st has one fewer date on the 2nd,
 * and 180 days later has none at all. Nothing would have said so: the list simply gets shorter,
 * and an empty list looks like a programme that is fully booked.
 *
 * **It only ever adds.** An existing row is never touched and never deleted, because by the time
 * this runs again that row may carry `seatsSold`, a guide, a price the team set, or a `closed`
 * status somebody chose. Removing a date is an admin action with a booking to answer for, not
 * something a job does at three in the morning. So a date that has since fallen inside a
 * blackout keeps its row and stops being *offered* — `isBookable` answers that, and
 * `ListDeparturesQuery` asks it on every read.
 *
 * It is a plain command with no transaction of its own: each date is one insert, independent of
 * the others, and a run that fails half way has simply created half the dates. The next run
 * creates the rest. Wrapping them would make a single bad date lose the lot.
 */
@Injectable()
export class GenerateDeparturesCommand {
  constructor(private readonly prisma: PrismaService) {}

  /** Every programme that has a schedule, or just one when a slug is given. */
  async run(now: Date = new Date(), slug?: string): Promise<DeparturesGenerated> {
    const programmes = await this.prisma.programme.findMany({
      where: {
        ...(slug === undefined ? {} : { slug }),
        // A programme with no schedule row departs on its type's defaults, but nobody has said
        // it departs at all. Generating 180 Saturdays for a draft somebody is still writing
        // would fill the admin's calendar with dates nobody chose.
        schedule: { isNot: null },
      },
      select: {
        id: true,
        schedule: true,
        type: { select: { code: true } },
        blackouts: { select: { fromDate: true, toDate: true } },
      },
    });

    let created = 0;

    for (const programme of programmes) {
      const schedule = scheduleFrom(programme.schedule, programme.type.code);
      const blackouts: Blackout[] = programme.blackouts;
      const wanted = scheduledDates(schedule, blackouts, now);
      if (wanted.length === 0) continue;

      // One query for the whole horizon rather than one per date: 180 dates is 180 round trips,
      // and this runs over every programme in the catalogue.
      const existing = await this.prisma.departure.findMany({
        where: {
          programmeId: programme.id,
          startDate: { gte: startOfUtcDay(now), lte: wanted[wanted.length - 1] },
        },
        select: { startDate: true },
      });

      const have = new Set(existing.map((row) => row.startDate.toISOString().slice(0, 10)));
      const missing = wanted.filter((date) => !have.has(date.toISOString().slice(0, 10)));
      if (missing.length === 0) continue;

      // `skipDuplicates` because `(programme_id, start_date)` is unique and two runs can
      // overlap — the job's own retry, or a deploy that starts a second worker. A unique index
      // the database enforces is the authority; this is only what stops it raising.
      const written = await this.prisma.departure.createMany({
        data: missing.map((date) => ({
          programmeId: programme.id,
          startDate: date,
          seats: schedule.seatsPerDeparture,
        })),
        skipDuplicates: true,
      });

      created += written.count;
    }

    return { programmesRead: programmes.length, created };
  }
}
