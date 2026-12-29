import { Injectable } from '@nestjs/common';
import { DomainError, fieldProblem } from '@tourpass/shared';

import { Prisma } from '../../../../generated/prisma/client.js';
import { versionConflict } from '../../../../platform/database/index.js';
import { PrismaService } from '../../../../platform/database/prisma.service.js';
import { RecordAuditCommand } from '../../../audit/index.js';
import {
  type DayEdits,
  dayFieldProblem,
  dayProblem,
  MAX_PLANNED_DAYS,
  plannedDays,
  type PlannedDay,
} from '../../domain/itinerary.js';
import { assertProgrammeEditable, type ProgrammeStatus } from '../../domain/programme.js';

export interface SavedItinerary {
  version: number;
  /** How many days were stored, which is not how many were sent: empty cards are dropped. */
  days: number;
}

/**
 * The day-by-day plan, saved as a whole — `UC-S03`, criterion 1.
 *
 * ## The plan is replaced, not patched
 *
 * `programme_days` is `@@unique([programmeId, dayNo])`, so the day numbers are the identity of
 * the rows and a reorder changes every one of them. Working out which rows to add, which to
 * update and which to drop would mean matching old rows to new ones by something — and there is
 * nothing to match them by, because a day has no identity of its own apart from its position.
 * Deleting and rewriting inside the transaction is both shorter and the only version that cannot
 * leave the numbers wrong.
 *
 * The same argument `update-programme.command.ts` makes for the cities, and for the same reason:
 * the order is part of the value.
 *
 * ## Nothing here checks that the plan is finished
 *
 * A programme may be saved with no days at all. The prototype's `peErrors(f, full)` asks for at
 * least one titled day only when a programme is **published**, and `TP-55` read the wizard's
 * three fields the same way: a draft is somewhere to put work in progress, and a screen that
 * refused to save an unfinished plan would be a screen that loses it.
 *
 * What *is* checked is each day on its own — a paragraph with no heading, a start time that is
 * not a clock, half a length — because those are mistakes rather than unfinished work.
 */
@Injectable()
export class SaveItineraryCommand {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: RecordAuditCommand,
  ) {}

  async run(
    id: string,
    version: number,
    days: readonly DayEdits[],
    actor: { id: string; ip?: string | null },
  ): Promise<SavedItinerary> {
    if (days.length > MAX_PLANNED_DAYS) {
      const refusal = dayFieldProblem('too_many_days', 0);
      throw new DomainError('VALIDATION_FAILED', refusal.message, { fields: refusal.fields });
    }

    // Validated against what was **sent**, so the index in the message is the index of the card
    // the person is looking at. Validating the tidied plan would name day 3 for a mistake on the
    // fourth card, because an empty card in front of it had been dropped.
    for (const [index, day] of days.entries()) {
      const problem = dayProblem(day);

      if (problem) {
        const refusal = dayFieldProblem(problem, index);
        throw new DomainError('VALIDATION_FAILED', refusal.message, { fields: refusal.fields });
      }
    }

    const plan = plannedDays(days);

    return this.prisma.$transaction(async (tx) => {
      const before = await tx.programme.findUnique({
        where: { id },
        select: {
          status: true,
          version: true,
          itinerary: {
            select: {
              dayNo: true,
              title: true,
              body: true,
              startTime: true,
              length: true,
              lengthUnit: true,
              whyWorthIt: true,
              thingsToDo: true,
              place: { select: { slug: true } },
            },
            orderBy: { dayNo: 'asc' },
          },
        },
      });

      if (!before) throw new DomainError('NOT_FOUND', 'No programme with that id.');

      assertProgrammeEditable(before.status as ProgrammeStatus);

      const places = await placesBySlug(tx, plan);

      // The version is bumped even though no column of `programmes` itself changes, and that is
      // the whole point of a version on the programme rather than on each table: an editor who
      // loaded the basics tab while somebody rewrote the plan has a stale form, and the next save
      // from either tab has to be told so.
      const saved = await tx.programme.updateMany({
        where: { id, version },
        data: { version: { increment: 1 } },
      });

      if (saved.count === 0) throw versionConflict('programme', version, before.version);

      await tx.programmeDay.deleteMany({ where: { programmeId: id } });

      if (plan.length > 0) {
        await tx.programmeDay.createMany({
          data: plan.map((day) => ({
            programmeId: id,
            dayNo: day.dayNo,
            title: day.title,
            body: day.body ?? Prisma.DbNull,
            placeId: day.placeSlug === null ? null : (places.get(day.placeSlug) ?? null),
            startTime: day.startTime,
            length: day.length,
            lengthUnit: day.lengthUnit,
            whyWorthIt: day.whyWorthIt ?? Prisma.DbNull,
            thingsToDo: day.thingsToDo,
          })),
        });
      }

      await this.audit.run(tx, {
        actor: { type: 'staff', id: actor.id },
        // `<entity>.<verb>`, which `assertAuditEntry` enforces so that UC-S23's action and
        // entity filters stay one fact. A hyphenated verb, like `payment.reconcile-mismatch`.
        action: 'programme.save-itinerary',
        entity: 'programme',
        entityId: id,
        before: { days: before.itinerary.map(auditShape) },
        after: { days: plan.map(auditShapeOfEdits) },
        ip: actor.ip ?? null,
      });

      return { version: version + 1, days: plan.length };
    });
  }
}

/**
 * The places a plan points at, refusing one that does not exist.
 *
 * **A day points at a `Place`, not at a city**, which is where this departs from the prototype:
 * `peDayDetails` builds its picker from `cityList()`, because the prototype's data has no
 * per-day place at all. `programme_days.place_id` has referenced `places` since `TP-88`, the
 * acceptance criterion says *"optional place"*, and there are thirteen places seeded with
 * opening hours, a visit length and a photograph — all of which a day of an itinerary wants and a
 * city cannot give. The schema is the better answer and it is the one followed.
 */
async function placesBySlug(
  tx: Prisma.TransactionClient,
  plan: readonly PlannedDay[],
): Promise<Map<string, string>> {
  const slugs = [...new Set(plan.map((day) => day.placeSlug).filter((slug) => slug !== null))];

  if (slugs.length === 0) return new Map();

  const found = await tx.place.findMany({ where: { slug: { in: slugs } }, select: { id: true, slug: true } });
  const bySlug = new Map(found.map((place) => [place.slug, place.id]));
  const missing = slugs.filter((slug) => !bySlug.has(slug));

  if (missing.length > 0) {
    const index = plan.findIndex((day) => day.placeSlug === missing[0]);
    const message = `No place called "${missing[0] ?? ''}".`;

    throw new DomainError('VALIDATION_FAILED', message, {
      ...fieldProblem(`days.${String(Math.max(index, 0))}.placeSlug`, 'unknown_place', message),
    });
  }

  return bySlug;
}

/** What the audit row records about a day. Enough to see what changed, not the whole row. */
function auditShape(day: {
  dayNo: number;
  title: unknown;
  body: unknown;
  startTime: string | null;
  length: number | null;
  lengthUnit: string | null;
  whyWorthIt: unknown;
  thingsToDo: unknown;
  place: { slug: string } | null;
}): Record<string, unknown> {
  return {
    dayNo: day.dayNo,
    title: day.title,
    body: day.body,
    place: day.place?.slug ?? null,
    startTime: day.startTime,
    length: day.length,
    lengthUnit: day.lengthUnit,
    whyWorthIt: day.whyWorthIt,
    thingsToDo: day.thingsToDo,
  };
}

function auditShapeOfEdits(day: PlannedDay): Record<string, unknown> {
  return {
    dayNo: day.dayNo,
    title: day.title,
    body: day.body,
    place: day.placeSlug,
    startTime: day.startTime,
    length: day.length,
    lengthUnit: day.lengthUnit,
    whyWorthIt: day.whyWorthIt,
    thingsToDo: day.thingsToDo,
  };
}
