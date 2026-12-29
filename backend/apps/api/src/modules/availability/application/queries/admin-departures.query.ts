import { Injectable } from '@nestjs/common';
import { DomainError } from '@tourpass/shared';

import { PrismaService } from '../../../../platform/database/prisma.service.js';
import { groupLimitsOf } from '../../domain/group-size.js';
import { bookingClosesAt, scheduleFrom, startOfUtcDay } from '../../domain/schedule.js';
import type { ScheduleEdits } from '../../domain/schedule-edit.js';
import { seatsLeft, type DepartureStatus } from '../../domain/seat-capacity.js';

export interface AdminDeparture {
  id: string;
  startDate: string;
  seats: number;
  seatsSold: number;
  seatsLeft: number;
  status: DepartureStatus;
  priceOverrideMinor: number | null;
  guideId: string | null;
  guideName: string | null;
  /** How many parties are still waiting or holding an offer, for the row's waitlist button. */
  waiting: number;
  /** When booking closes, so a planner can see why a near date is not selling. */
  bookingClosesAt: string;
  version: number;
}

/** A guide a planner may put on a date. `guides.name` is one string, not a translated column. */
export interface GuideOption {
  id: string;
  name: string;
}

export interface AdminDepartures {
  departures: AdminDeparture[];
  /** What the schedule gives a new date, so the two halves of the tab agree. */
  seatsPerDeparture: number;
  /** The form the dates were generated from, in the shape the save takes back. */
  schedule: ScheduleEdits;
  /** Carried in this one read rather than asked for separately, the way the editor loads its
   * four tabs at once (`D66`): a row offering guides by name is the whole of criterion 2's
   * guide half, and a second request for a list of nine is a second round trip for nothing. */
  guides: GuideOption[];
}

/**
 * Every departure of one programme, for the planner who owns it — `UC-S04`, criterion 2.
 *
 * ## It filters by nothing, and that is the difference from the public read
 *
 * `ListDeparturesQuery` answers what a visitor may book: it drops anything `isBookable` refuses —
 * closed, past its cut-off, inside a blackout, on a paused programme. The one person who must
 * see a closed date is the one who closed it, exactly as `admin-programme.query.ts` argues for a
 * draft. A planner looking for *"why is nobody booking 14 March"* needs 14 March to be on the
 * screen.
 *
 * **Past departures are left out**, which is not the same thing. A programme that has run for a
 * year has three hundred of them and none can be edited to any purpose; the manifest and the
 * history are `UC-S06` and `UC-S23`. So this starts at today, the same boundary
 * `GenerateDeparturesCommand` writes from.
 *
 * ## `seatsOffered` is passed to `seatsLeft` and not computed here
 *
 * A live waitlist offer holds seats (`TP-78`), and `seatsLeft` is the one definition of what is
 * free — `get-quote.query.ts` had a second copy of that arithmetic until `TP-78` found it. The
 * count of held seats comes from the same group-by as the waiting count, so the list is two
 * queries whatever the number of departures.
 */
@Injectable()
export class AdminDeparturesQuery {
  constructor(private readonly prisma: PrismaService) {}

  async run(programmeId: string, now: Date = new Date()): Promise<AdminDepartures> {
    const programme = await this.prisma.programme.findUnique({
      where: { id: programmeId },
      select: {
        schedule: true,
        type: { select: { code: true } },
        blackouts: {
          orderBy: { fromDate: 'asc' },
          select: { fromDate: true, toDate: true, reason: true },
        },
      },
    });

    if (!programme) throw new DomainError('NOT_FOUND', 'No programme with that id.');

    const schedule = scheduleFrom(programme.schedule, programme.type.code);
    const limits = groupLimitsOf(programme.schedule);

    const rows = await this.prisma.departure.findMany({
      where: { programmeId, startDate: { gte: startOfUtcDay(now) } },
      orderBy: { startDate: 'asc' },
      select: {
        id: true,
        startDate: true,
        seats: true,
        seatsSold: true,
        status: true,
        priceOverrideMinor: true,
        guideId: true,
        version: true,
        guide: { select: { name: true } },
      },
    });

    const counts = await this.waitingBy(
      rows.map((row) => row.id),
      now,
    );

    const guides = await this.prisma.guide.findMany({
      where: { status: 'active' },
      orderBy: { name: 'asc' },
      select: { id: true, name: true },
    });

    return {
      seatsPerDeparture: schedule.seatsPerDeparture,
      guides,
      schedule: {
        mode: schedule.mode,
        weekdays: schedule.weekdays,
        seatsPerDeparture: schedule.seatsPerDeparture,
        cutoffHours: schedule.cutoffHours,
        runsFrom: isoDay(schedule.runsFrom),
        runsUntil: isoDay(schedule.runsUntil),
        horizonDays: schedule.horizonDays,
        minPax: limits.minPax,
        maxPax: limits.maxPax,
        paused: schedule.paused,
        blackouts: programme.blackouts.map((period) => ({
          fromDate: isoDay(period.fromDate) ?? '',
          toDate: isoDay(period.toDate) ?? '',
          reason: period.reason,
        })),
      },
      departures: rows.map((row) => {
        const held = counts.get(row.id) ?? { waiting: 0, seatsOffered: 0 };

        return {
          id: row.id,
          startDate: row.startDate.toISOString().slice(0, 10),
          seats: row.seats,
          seatsSold: row.seatsSold,
          seatsLeft: seatsLeft({
            seats: row.seats,
            seatsSold: row.seatsSold,
            seatsOffered: held.seatsOffered,
            status: row.status,
          }),
          status: row.status,
          priceOverrideMinor: row.priceOverrideMinor,
          guideId: row.guideId,
          guideName: row.guide?.name ?? null,
          waiting: held.waiting,
          bookingClosesAt: bookingClosesAt(schedule, row.startDate).toISOString(),
          version: row.version,
        };
      }),
    };
  }

  /**
   * How many parties are waiting on each departure, and how many seats their live offers hold.
   *
   * One query for every departure rather than one each: a 180-day horizon is 180 round trips.
   * `offered` counts towards both — a party holding an offer has not booked and is still on the
   * list — and only an offer that has not lapsed holds a seat, which is the `> now` that
   * `seatsLeft`'s callers have had to remember since `TP-78`.
   */
  private async waitingBy(
    departureIds: string[],
    now: Date,
  ): Promise<Map<string, { waiting: number; seatsOffered: number }>> {
    if (departureIds.length === 0) return new Map();

    const entries = await this.prisma.waitlistEntry.findMany({
      where: { departureId: { in: departureIds }, status: { in: ['waiting', 'offered'] } },
      select: { departureId: true, status: true, pax: true, offerExpiresAt: true },
    });

    const counts = new Map<string, { waiting: number; seatsOffered: number }>();

    for (const entry of entries) {
      const held = counts.get(entry.departureId) ?? { waiting: 0, seatsOffered: 0 };
      const live = entry.status === 'offered' && (entry.offerExpiresAt?.getTime() ?? 0) > now.getTime();

      counts.set(entry.departureId, {
        waiting: held.waiting + 1,
        seatsOffered: held.seatsOffered + (live ? entry.pax : 0),
      });
    }

    return counts;
  }
}

/** A `date` column as the form reads one. Null stays null: an open-ended season has no day. */
function isoDay(moment: Date | null): string | null {
  return moment === null ? null : moment.toISOString().slice(0, 10);
}
