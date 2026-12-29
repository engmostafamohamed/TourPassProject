import { Injectable } from '@nestjs/common';
import { DomainError, fieldProblem } from '@tourpass/shared';

import { isUniqueViolation } from '../../../../platform/database/index.js';
import { PrismaService } from '../../../../platform/database/prisma.service.js';
import { RecordAuditCommand } from '../../../audit/index.js';
import { assertProgrammeEditable, type ProgrammeStatus } from '../../../catalog/index.js';
import { MAX_SEATS_PER_DEPARTURE } from '../../domain/departure-edit.js';
import { isBlocked, scheduleFrom, startOfUtcDay } from '../../domain/schedule.js';

export interface AddedDeparture {
  id: string;
  startDate: string;
  seats: number;
  /** So the row the screen adds can be edited without re-reading the whole list. */
  version: number;
}

/**
 * One date, added by hand — `UC-S04`, criterion 1, for the mode that generates nothing.
 *
 * `scheduledDates` returns an empty list for `dates` mode and says why in its own comment:
 * *"those are entered one by one in the admin, so there is nothing to generate"*. This is that
 * admin. A programme on a weekly or daily schedule can use it too — a planner adding one extra
 * Tuesday to a Saturday programme is an ordinary thing to want, and the row is the same row.
 *
 * **The unique index is the duplicate check**, not a query in front of it:
 * `@@unique([programmeId, startDate])` means two taps a millisecond apart cannot both insert,
 * which a read-then-write cannot promise. The insert *is* the check, as `payment_events`
 * (`TP-101`) and `waitlist_entries` (`TP-47`) already are.
 *
 * The seats come from the schedule, so a date added by hand carries the same capacity as one the
 * job generates. Changing it is `SetDepartureCommand`'s job and not this one's: two screens that
 * can both set the seats of a new departure is two places the number is decided.
 *
 * **A blacked-out day is refused**, and that was found by adding one and watching it work. The
 * row would exist, the planner would see it in this list, and `isBookable` would never offer it
 * to a visitor — a date that is on the screen and on sale nowhere, with nothing saying why. The
 * season window is the same fact by a different name: a date outside `runsFrom`–`runsUntil` is
 * blocked too. Generation already skips both (`TP-97`), so this is the hand-written door into the
 * same rule, and the refusal says which one stopped it so the planner can shorten the blackout.
 */
@Injectable()
export class AddDepartureCommand {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: RecordAuditCommand,
  ) {}

  async run(
    programmeId: string,
    startDate: string,
    actor: { id: string; ip?: string | null },
  ): Promise<AddedDeparture> {
    const date = new Date(`${startDate}T00:00:00.000Z`);

    if (date.getTime() < startOfUtcDay(new Date()).getTime()) {
      const message = 'That date has already passed.';
      throw new DomainError('VALIDATION_FAILED', message, fieldProblem('startDate', 'date_in_past', message));
    }

    return this.prisma.$transaction(async (tx) => {
      const programme = await tx.programme.findUnique({
        where: { id: programmeId },
        select: { status: true, schedule: true, type: { select: { code: true } } },
      });

      if (!programme) throw new DomainError('NOT_FOUND', 'No programme with that id.');

      assertProgrammeEditable(programme.status as ProgrammeStatus);

      const schedule = scheduleFrom(programme.schedule, programme.type.code);
      const blackouts = await tx.blackoutPeriod.findMany({
        where: { programmeId },
        select: { fromDate: true, toDate: true },
      });

      if (isBlocked(schedule, blackouts, date)) {
        const message = 'The programme does not run on that date.';
        throw new DomainError(
          'VALIDATION_FAILED',
          message,
          fieldProblem('startDate', 'date_blacked_out', message),
        );
      }

      const seats = Math.min(schedule.seatsPerDeparture, MAX_SEATS_PER_DEPARTURE);

      const departure = await tx.departure
        .create({ data: { programmeId, startDate: date, seats }, select: { id: true, version: true } })
        .catch((error: unknown) => {
          // `departures` has exactly one unique index, `(programme_id, start_date)`, so the
          // code alone says what happened and reading the constraint name would be a second
          // thing to keep in step with a migration.
          if (isUniqueViolation(error)) {
            const message = 'This programme already departs on that date.';
            throw new DomainError(
              'VALIDATION_FAILED',
              message,
              fieldProblem('startDate', 'date_taken', message),
            );
          }

          throw error;
        });

      await this.audit.run(tx, {
        actor: { type: 'staff', id: actor.id },
        action: 'departure.create',
        entity: 'departure',
        entityId: departure.id,
        before: null,
        after: { programmeId, startDate, seats },
        ip: actor.ip ?? null,
      });

      return { id: departure.id, startDate, seats, version: departure.version };
    });
  }
}
