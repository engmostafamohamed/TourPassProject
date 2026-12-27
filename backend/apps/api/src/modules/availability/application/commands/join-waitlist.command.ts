import { Injectable } from '@nestjs/common';
import { DomainError } from '@tourpass/shared';

import { visibleToVisitorsWhere } from '../../../catalog/index.js';
import { normalizeEmail, normalizePhone } from '../../../customers/index.js';
import { PrismaService } from '../../../../platform/database/index.js';
import { groupFieldProblem, groupLimitsOf, groupSizeProblem } from '../../domain/group-size.js';
import { isBookable, scheduleFrom } from '../../domain/schedule.js';
import { seatsLeft } from '../../domain/seat-capacity.js';
import { type WaitlistProblem, alreadyWaiting, waitlistJoinProblem } from '../../domain/waitlist.js';

/** What a visitor leaves: who they are, how to reach them, and how many are travelling. */
export interface WaitlistRequest {
  programmeSlug: string;
  /** The departure day, `2027-03-06`. */
  date: string;
  name: string;
  email: string;
  /** Optional, and E.164 when it is given. Nothing can be sent to it until `v1.4.0`. */
  phone: string | null;
  travellers: number;
  /** Which language to write the offer in. */
  locale: string;
}

export interface WaitlistJoined {
  entryId: string;
  date: string;
  travellers: number;
  /**
   * True when this submit found them already on the list.
   *
   * The criterion is "I am not added twice", not "I am told off": the second submit answers the
   * same thing as the first so the page can say "you are on the list" either way, and this is
   * only here so the page may say "you were already" where that reads better.
   */
  alreadyWaiting: boolean;
}

/**
 * Puts somebody on the waitlist of a date they cannot book.
 *
 * **No lock, deliberately**, which is worth saying next to `Take SeatsCommand` and
 * `RedeemVoucherCommand`, both of which hold one. Those two hand out something scarce — the last
 * seat, the hundredth use of a code — and a reader that is a moment stale sells it twice. A
 * place on a waitlist is not scarce: everybody who asks gets one, and the only thing that can
 * race is the `seats_available` check, where being a moment stale means accepting an entry that
 * `UC-J03` will offer a seat to immediately. That is the harmless direction.
 *
 * The one thing that must not happen twice is the **same person** on one date, and the unique
 * index on `(departure_id, email)` is what prevents it — the insert is the check, the same way
 * `payment_events.provider_event_id` is for a repeated webhook (`TP-101`). A query first would
 * be two identical submits both reading "not waiting".
 */
@Injectable()
export class JoinWaitlistCommand {
  constructor(private readonly prisma: PrismaService) {}

  /**
   * @throws `NOT_FOUND` when there is no such programme, or no departure on that date.
   * @throws `VALIDATION_FAILED` when the party is outside what the programme sells.
   * @throws `DEPARTURE_CLOSED` when the date is past its cut-off, blacked out or closed.
   * @throws `WAITLIST_NOT_NEEDED` when there is room for this party right now.
   */
  async run(request: WaitlistRequest, now: Date): Promise<WaitlistJoined> {
    const programme = await this.prisma.programme.findFirst({
      where: { slug: request.programmeSlug, ...visibleToVisitorsWhere(now) },
      select: {
        id: true,
        type: { select: { code: true } },
        schedule: true,
        blackouts: { select: { fromDate: true, toDate: true } },
      },
    });

    if (!programme) {
      throw new DomainError('NOT_FOUND', 'No such programme.', { slug: request.programmeSlug });
    }

    const departure = await this.prisma.departure.findFirst({
      where: { programmeId: programme.id, startDate: new Date(`${request.date}T00:00:00.000Z`) },
      select: { id: true, seats: true, seatsSold: true, status: true, startDate: true },
    });

    if (!departure) {
      throw new DomainError('NOT_FOUND', 'No departure on that date.', { date: request.date });
    }

    // Seats a live waitlist offer is holding are not available to this party either (`TP-78`),
    // so a date whose last seats are promised to somebody else is one they may rightly wait
    // for. If that offer lapses unused they are exactly who it passes to.
    const seatsOffered = await this.prisma.waitlistEntry.aggregate({
      where: { departureId: departure.id, status: 'offered', offerExpiresAt: { gt: now } },
      _sum: { pax: true },
    });

    // The ceiling is the programme's own, not the prototype's flat 20 (`pxWaitAdd`). A party
    // above `maxPax` cannot book any date ever, so an entry for one could never be offered
    // anything — `UC-J03` skips a party that does not fit.
    const limits = groupLimitsOf(programme.schedule);
    const group = groupSizeProblem(limits, request.travellers);
    if (group) {
      throw new DomainError('VALIDATION_FAILED', 'That number of travellers cannot be booked.', {
        fields: [groupFieldProblem(group, limits)],
      });
    }

    const schedule = scheduleFrom(programme.schedule, programme.type.code);
    const problem = waitlistJoinProblem({
      bookable: isBookable(schedule, programme.blackouts, departure.startDate, now),
      status: departure.status,
      seatsLeft: seatsLeft({ ...departure, seatsOffered: seatsOffered._sum.pax ?? 0 }),
      limits,
      pax: request.travellers,
    });

    if (problem) throw refusal(problem, request.date);

    return this.write(departure.id, request);
  }

  /**
   * Insert, and treat the unique index as the answer to "are they already on it".
   *
   * An entry they withdrew or whose offer lapsed is revived rather than duplicated, because one
   * person has one row per departure for ever: `alreadyWaiting` is what tells the two apart.
   */
  private async write(departureId: string, request: WaitlistRequest): Promise<WaitlistJoined> {
    const email = normalizeEmail(request.email);
    const data = {
      name: request.name.trim(),
      email,
      // Normalised to E.164 like the booking's lead (`TP-44`), so the same person's number is
      // the same string wherever this product stores it.
      phone: request.phone === null ? null : normalizePhone(request.phone),
      pax: request.travellers,
      locale: request.locale,
    };

    const created = await this.prisma.waitlistEntry
      .create({ data: { departureId, ...data }, select: { id: true } })
      .catch((error: unknown) => {
        if (!isUniqueViolation(error)) throw error;

        return null;
      });

    if (created) {
      return {
        entryId: created.id,
        date: request.date,
        travellers: request.travellers,
        alreadyWaiting: false,
      };
    }

    const row = await this.prisma.waitlistEntry.findUniqueOrThrow({
      where: { departureId_email: { departureId, email } },
      select: { id: true, status: true, pax: true },
    });

    if (alreadyWaiting(row.status)) {
      // Nothing is written. A second submit is the same request, and overwriting their party
      // size from a form they may have mistyped is a change nobody asked for.
      return {
        entryId: row.id,
        date: request.date,
        travellers: row.pax,
        alreadyWaiting: true,
      };
    }

    await this.prisma.waitlistEntry.update({
      where: { id: row.id },
      // `offeredAt` and `offerExpiresAt` are cleared with the status: a revived entry has not
      // been offered anything, and leaving last month's offer on it would make `UC-J03` read a
      // waiting entry as one that is already deciding.
      data: { ...data, status: 'waiting', offeredAt: null, offerExpiresAt: null },
    });

    return {
      entryId: row.id,
      date: request.date,
      travellers: request.travellers,
      alreadyWaiting: false,
    };
  }
}

function refusal(problem: WaitlistProblem, date: string): DomainError {
  if (problem === 'date_closed') {
    return new DomainError('DEPARTURE_CLOSED', 'That departure is closed for booking.', { date });
  }

  return new DomainError('WAITLIST_NOT_NEEDED', 'There is room on that date, so book it.', {
    date,
  });
}

/**
 * `P2002` is the code whatever the driver is. What this deliberately does **not** do is read
 * which field collided: Prisma 7 reports the database's own constraint name under
 * `meta.driverAdapterError`, not the `meta.target` the old query engine used, and reading the
 * wrong one is how a duplicate email answered 500 for four days (`CLAUDE.md`, 2026-12-15). There
 * is exactly one unique index on this table, so the code alone says what happened.
 */
function isUniqueViolation(error: unknown): boolean {
  return typeof error === 'object' && error !== null && 'code' in error && error.code === 'P2002';
}
