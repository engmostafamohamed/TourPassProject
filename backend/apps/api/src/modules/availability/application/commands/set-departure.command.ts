import { Injectable } from '@nestjs/common';
import { DomainError, fieldProblem } from '@tourpass/shared';

import { versionConflict, type PrismaTransaction } from '../../../../platform/database/index.js';
import { PrismaService } from '../../../../platform/database/prisma.service.js';
import { RecordAuditCommand } from '../../../audit/index.js';
import { departureFieldProblem, departureProblem, type DepartureEdits } from '../../domain/departure-edit.js';

export interface SavedDeparture {
  version: number;
}

/**
 * One departure's seats, price, status and guide — `UC-S04`, criteria 2 and 3.
 *
 * ## The seat count is compared against the row, inside the transaction
 *
 * `seatsSold` is only ever changed inside the booking transaction with the departure row locked
 * (`TP-99`), which means the number on the planner's screen is as old as the page. So this reads
 * the row inside its own transaction and asks `departureProblem` there. Checking it against the
 * figure the form sent back would let a booking taken while the form was open slip under the
 * check — and the whole point of criterion 3 is that it cannot.
 *
 * **It does not lock the row.** `updateMany({ where: { id, version } })` is one statement, so the
 * read and the write cannot be separated and two planners cannot both win; and a `FOR UPDATE`
 * here would make a planner's save hold the row the checkout wants, which is the opposite trade
 * from the one `TP-99` made. The small window it leaves — a booking committing between the read
 * and the update — cannot oversell: `TakeSeatsCommand` locks the row and reads `seats` itself, so
 * a seat count lowered under it is seen by the booking, not missed by it.
 *
 * ## A guide, and why it is checked here
 *
 * `Departure.guideId` **is** a foreign key, unlike the guide inside a policy, so the database
 * would refuse an unknown one — with `P2003` and a message naming a constraint. Asking first is
 * what turns that into a sentence a planner can act on, on the field they typed it into.
 */
@Injectable()
export class SetDepartureCommand {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: RecordAuditCommand,
  ) {}

  async run(
    id: string,
    version: number,
    edits: DepartureEdits,
    actor: { id: string; ip?: string | null },
  ): Promise<SavedDeparture> {
    return this.prisma.$transaction(async (tx) => {
      const before = await tx.departure.findUnique({
        where: { id },
        select: {
          seats: true,
          seatsSold: true,
          status: true,
          priceOverrideMinor: true,
          guideId: true,
          version: true,
          programmeId: true,
        },
      });

      if (!before) throw new DomainError('NOT_FOUND', 'No departure with that id.');

      const problem = departureProblem(edits, before.seatsSold);

      if (problem) {
        const refusal = departureFieldProblem(problem, before.seatsSold);
        throw new DomainError('VALIDATION_FAILED', refusal.message, { fields: refusal.fields });
      }

      await assertGuideExists(tx, edits.guideId);

      const saved = await tx.departure.updateMany({
        where: { id, version },
        data: {
          seats: edits.seats,
          status: edits.status,
          priceOverrideMinor: edits.priceOverrideMinor,
          guideId: edits.guideId,
          version: { increment: 1 },
        },
      });

      if (saved.count === 0) throw versionConflict('departure', version, before.version);

      await this.audit.run(tx, {
        actor: { type: 'staff', id: actor.id },
        action: 'departure.update',
        entity: 'departure',
        entityId: id,
        before: {
          seats: before.seats,
          status: before.status,
          priceOverrideMinor: before.priceOverrideMinor,
          guideId: before.guideId,
        },
        after: {
          seats: edits.seats,
          status: edits.status,
          priceOverrideMinor: edits.priceOverrideMinor,
          guideId: edits.guideId,
        },
        ip: actor.ip ?? null,
      });

      return { version: version + 1 };
    });
  }
}

async function assertGuideExists(tx: PrismaTransaction, guideId: string | null): Promise<void> {
  if (guideId === null) return;

  const guide = await tx.guide.findUnique({ where: { id: guideId }, select: { id: true } });

  if (!guide) {
    const message = 'No guide with that id.';
    throw new DomainError('VALIDATION_FAILED', message, fieldProblem('guideId', 'unknown_guide', message));
  }
}
