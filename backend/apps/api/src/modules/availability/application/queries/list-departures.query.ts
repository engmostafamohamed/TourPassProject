import { Injectable } from '@nestjs/common';
import { DomainError } from '@tourpass/shared';

import { PrismaService } from '../../../../platform/database/prisma.service.js';
import { visibleToVisitorsWhere } from '../../../catalog/index.js';
import { convertMinor, US_DOLLAR, type Currency } from '../../../settings/index.js';
import {
  dateHasRoomFor,
  groupLimitsOf,
  groupSizeProblem,
  type GroupLimits,
  type GroupSizeProblem,
} from '../../domain/group-size.js';
import { availabilityOf, waitlistAvailable } from '../../domain/seat-capacity.js';
import {
  bookingClosesAt,
  isBookable,
  scheduleFrom,
  startOfUtcDay,
  type Blackout,
} from '../../domain/schedule.js';

export interface DepartureOption {
  /** `2027-03-06`, a calendar day: a trip date is a date, not an instant (D12). */
  date: string;
  seatsLeft: number;
  full: boolean;
  guaranteed: boolean;
  /** Still inside the booking window: past the cut-off this is false and nothing is offered. */
  bookable: boolean;
  waitlistOpen: boolean;
  /**
   * Room for the group that was asked about, and null when none was. Answered here rather than
   * left to the page: the ceiling is the lower of the seats left and the booking maximum, and a
   * page checking only the seats would offer a date it cannot sell.
   */
  fitsGroup: boolean | null;
  /** Minor units, when this date costs something other than the programme's base price. */
  priceOverrideMinor: number | null;
}

export interface Departures {
  /** `request` means the dates are arranged by hand, so the page asks rather than lists. */
  onRequest: boolean;
  /** True when the programme is paused: dates exist but none is being sold. */
  paused: boolean;
  /** How large a booking may be. The page needs both to stop the traveller counts in the right place. */
  limits: GroupLimits;
  /**
   * Why the group asked about may not book at all, whatever date it picks, and null when it may
   * or when no group was named. Separate from `fitsGroup` because it belongs beside the
   * traveller counts and not beside a date.
   */
  groupProblem: GroupSizeProblem | null;
  items: DepartureOption[];
}

/** Enough to choose from without turning the page into a calendar. */
const DEFAULT_LIMIT = 12;
const MAX_LIMIT = 60;

/** The prototype's own ceiling for a programme with no schedule row to read one from. */

/**
 * The next departures a visitor can pick from.
 *
 * Reads stored `Departure` rows rather than computing dates, which is the difference from the
 * prototype: a row is something the booking transaction can lock, and a computed date is not
 * (CLAUDE.md). `GenerateDeparturesCommand` is what creates them, and the `roll-departure-horizon`
 * job is what keeps doing it (`TP-97`).
 *
 * Past dates and dates past their cut-off are filtered out here rather than in the page: a
 * date that cannot be booked is not an option, and showing it greyed out only invites the
 * question of why.
 */
@Injectable()
export class ListDeparturesQuery {
  constructor(private readonly prisma: PrismaService) {}

  async run(
    slug: string,
    limit = DEFAULT_LIMIT,
    travellers: number | null = null,
    now: Date = new Date(),
    currency: Currency = US_DOLLAR,
  ): Promise<Departures> {
    const take = Math.min(Math.max(limit, 1), MAX_LIMIT);

    const programme = await this.prisma.programme.findFirst({
      where: { slug, ...visibleToVisitorsWhere(now) },
      // The type is read because the schedule defaults depend on it: a day trip closes 12 hours
      // ahead and a package 48, and a programme with no schedule row has to be told apart.
      select: {
        id: true,
        schedule: true,
        type: { select: { code: true } },
        blackouts: { select: { fromDate: true, toDate: true } },
      },
    });

    // The same 404 the programme itself gives, for the same reason: an unpublished slug must
    // not be distinguishable from one that never existed.
    if (!programme) throw new DomainError('NOT_FOUND', 'No such programme.', { slug });

    // One function for both readers. `CreateBookingCommand` enforces the same limits, and until
    // `TP-453` it read them nowhere and enforced nothing.
    const limits: GroupLimits = groupLimitsOf(programme.schedule);

    // The row where there is one, the type's defaults where there is not, the prototype's clamps
    // over both. Built here by hand until `TP-97`, with `weekdays: []` — true only because
    // `isBookable` happens not to read them.
    const schedule = scheduleFrom(programme.schedule, programme.type.code);
    const blackouts: Blackout[] = programme.blackouts;
    const groupProblem = travellers === null ? null : groupSizeProblem(limits, travellers);

    if (schedule.mode === 'request') {
      return { onRequest: true, paused: schedule.paused, limits, groupProblem, items: [] };
    }

    const rows = await this.prisma.departure.findMany({
      where: {
        programmeId: programme.id,
        startDate: { gte: startOfUtcDay(now) },
        status: { not: 'closed' },
      },
      orderBy: { startDate: 'asc' },
      // More than asked for, because the cut-off filter below removes the nearest ones: taking
      // exactly `take` would return a short list on the day a departure closes.
      take: take + 7,
      select: {
        id: true,
        startDate: true,
        seats: true,
        seatsSold: true,
        status: true,
        priceOverrideMinor: true,
      },
    });

    // What live waitlist offers are holding, for every date on this page at once (`TP-78`). One
    // query rather than one per date, and the dates with no offer are simply absent from it.
    const offered = await this.offeredSeatsFor(
      rows.map((row) => row.id),
      now,
    );

    const items = rows
      .map((row) => {
        const seats = availabilityOf({ ...row, seatsOffered: offered.get(row.id) ?? 0 });
        // The blackouts are read now. Both call sites passed `[]` until `TP-97`, so a date
        // inside a blackout was still offered — `blackout_periods` had a table, an index and no
        // reader at all.
        const bookable = isBookable(schedule, blackouts, row.startDate, now);

        return {
          date: row.startDate.toISOString().slice(0, 10),
          seatsLeft: seats.seatsLeft,
          full: seats.full,
          guaranteed: seats.guaranteed,
          bookable,
          waitlistOpen: waitlistAvailable({ ...row, seatsOffered: offered.get(row.id) ?? 0 }, bookable),
          fitsGroup: travellers === null ? null : dateHasRoomFor(limits, seats.seatsLeft, travellers),
          // Null stays null: "this date costs the usual" is not an amount, and converting
          // it would turn no-override into a price of nothing.
          priceOverrideMinor:
            row.priceOverrideMinor === null ? null : convertMinor(row.priceOverrideMinor, currency),
        };
      })
      .filter((option) => option.bookable)
      .slice(0, take);

    return { onRequest: false, paused: schedule.paused, limits, groupProblem, items };
  }

  /**
   * How many seats a live waitlist offer is holding, per departure.
   *
   * The expiry is part of the question and not left to the sweep: an entry keeps `offered` until
   * a job lapses it, so reading the status alone would hide a seat for up to five minutes after
   * it was really free again. `TakeSeatsCommand` asks the same thing the same way, so the page
   * and the sale cannot disagree about which seats are spoken for.
   */
  private async offeredSeatsFor(departureIds: readonly string[], now: Date): Promise<Map<string, number>> {
    if (departureIds.length === 0) return new Map();

    const held = await this.prisma.waitlistEntry.groupBy({
      by: ['departureId'],
      where: { departureId: { in: [...departureIds] }, status: 'offered', offerExpiresAt: { gt: now } },
      _sum: { pax: true },
    });

    return new Map(held.map((row) => [row.departureId, row._sum.pax ?? 0]));
  }
}

/** Exported for the controller's documentation; the cut-off is the schedule's, not a constant. */
export { bookingClosesAt };
