import { Injectable } from '@nestjs/common';
import { DomainError } from '@tourpass/shared';

import { versionConflict } from '../../../../platform/database/index.js';
import { PrismaService } from '../../../../platform/database/prisma.service.js';
import { RecordAuditCommand } from '../../../audit/index.js';
import { assertProgrammeEditable, type ProgrammeStatus } from '../../../catalog/index.js';
import {
  scheduleFieldProblem,
  scheduleProblem,
  tidySchedule,
  type ScheduleEdits,
} from '../../domain/schedule-edit.js';
import { GenerateDeparturesCommand } from './generate-departures.command.js';

export interface SavedSchedule {
  version: number;
  /** How many departures the save created, so the screen can say so rather than guess. */
  departuresCreated: number;
}

/**
 * When a programme departs, saved as a whole — `UC-S04`, criterion 1.
 *
 * ## It is checked against the programme's version, not one of its own
 *
 * `schedules` has no version column and needs none. This is the programme editor's fifth tab,
 * and `D66` already made the four tabs share one read and one number: a planner opens the
 * editor once and every tab is checked against the version that read answered with. So the save
 * bumps `programmes.version` exactly as `SaveItineraryCommand` and `SavePoliciesCommand` do, and
 * somebody whose form is behind gets `TP-55`'s conflict screen here too, with nothing written.
 *
 * Giving `schedules` its own version would mean a second number on one screen, and a conflict a
 * planner could resolve on one tab while the other stayed stale.
 *
 * ## It generates straight away, and that is the point of the whole command
 *
 * `roll-departure-horizon` runs once a day (`TP-97`). Without this, a planner saves a weekly
 * schedule, looks at the departure list, sees nothing, and has no way to tell that from a save
 * that failed — the failure mode `TP-97` describes, where *"a programme with no dates looks
 * exactly like one that is fully booked"*. So `GenerateDeparturesCommand` runs **after the
 * transaction commits**, reading the schedule that was just written rather than the one in hand:
 * generating inside it would mean two writers of `departures` in one transaction, one of them
 * holding rows the booking lock wants.
 *
 * A `dates` or `request` schedule generates nothing, which `scheduledDates` already decides, so
 * nothing here has to know which modes those are.
 */
@Injectable()
export class SaveScheduleCommand {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: RecordAuditCommand,
    private readonly generate: GenerateDeparturesCommand,
  ) {}

  async run(
    id: string,
    version: number,
    edits: ScheduleEdits,
    actor: { id: string; ip?: string | null },
  ): Promise<SavedSchedule> {
    const fault = scheduleProblem(edits);

    if (fault) {
      const refusal = scheduleFieldProblem(fault);
      throw new DomainError('VALIDATION_FAILED', refusal.message, { fields: refusal.fields });
    }

    const tidy = tidySchedule(edits);

    const slug = await this.prisma.$transaction(async (tx) => {
      const before = await tx.programme.findUnique({
        where: { id },
        select: {
          slug: true,
          status: true,
          version: true,
          // Only the columns this screen writes, so the audit row is a diff a person can read
          // rather than `updatedAt` and two settings no form here touches.
          schedule: {
            select: {
              mode: true,
              weekdays: true,
              seatsPerDeparture: true,
              cutoffHours: true,
              runsFrom: true,
              runsUntil: true,
              horizonDays: true,
              minPax: true,
              maxPax: true,
              paused: true,
            },
          },
          blackouts: { select: { fromDate: true, toDate: true, reason: true } },
        },
      });

      if (!before) throw new DomainError('NOT_FOUND', 'No programme with that id.');

      assertProgrammeEditable(before.status as ProgrammeStatus);

      const saved = await tx.programme.updateMany({
        where: { id, version },
        data: { version: { increment: 1 } },
      });

      if (saved.count === 0) throw versionConflict('programme', version, before.version);

      const row = {
        mode: tidy.mode,
        weekdays: tidy.weekdays,
        seatsPerDeparture: tidy.seatsPerDeparture,
        cutoffHours: tidy.cutoffHours,
        runsFrom: dateOrNull(tidy.runsFrom),
        runsUntil: dateOrNull(tidy.runsUntil),
        horizonDays: tidy.horizonDays,
        minPax: tidy.minPax,
        maxPax: tidy.maxPax,
        paused: tidy.paused,
      };

      // Upsert, because a programme created by the wizard has no schedule row at all: this is
      // the screen that gives it one, and the first save must not be the one that fails.
      await tx.schedule.upsert({
        where: { programmeId: id },
        create: { programmeId: id, ...row },
        update: row,
      });

      // Replaced rather than diffed. A blackout has no identity a form can send back — two
      // ranges over the same dates are the same range — so working out which rows to keep would
      // be more code with more ways to leave a stale one behind.
      await tx.blackoutPeriod.deleteMany({ where: { programmeId: id } });

      if (tidy.blackouts.length > 0) {
        await tx.blackoutPeriod.createMany({
          data: tidy.blackouts.map((period) => ({
            programmeId: id,
            fromDate: new Date(`${period.fromDate}T00:00:00.000Z`),
            toDate: new Date(`${period.toDate}T00:00:00.000Z`),
            reason: period.reason,
          })),
        });
      }

      await this.audit.run(tx, {
        actor: { type: 'staff', id: actor.id },
        action: 'programme.save-schedule',
        entity: 'programme',
        entityId: id,
        before: {
          schedule: before.schedule && {
            ...before.schedule,
            runsFrom: isoDay(before.schedule.runsFrom),
            runsUntil: isoDay(before.schedule.runsUntil),
          },
          blackouts: before.blackouts.map((period) => ({
            fromDate: isoDay(period.fromDate),
            toDate: isoDay(period.toDate),
            reason: period.reason,
          })),
        },
        after: {
          schedule: { ...row, runsFrom: tidy.runsFrom, runsUntil: tidy.runsUntil },
          blackouts: tidy.blackouts,
        },
        ip: actor.ip ?? null,
      });

      return before.slug;
    });

    const generated = await this.generate.run(new Date(), slug);

    return { version: version + 1, departuresCreated: generated.created };
  }
}

/** A `date` column takes midnight UTC, the way every other date in this product is stored (`D12`). */
function dateOrNull(day: string | null): Date | null {
  return day === null ? null : new Date(`${day}T00:00:00.000Z`);
}

/** The other direction, so an audit row's two sides are the same shape and really do compare. */
function isoDay(moment: Date | null): string | null {
  return moment === null ? null : moment.toISOString().slice(0, 10);
}
