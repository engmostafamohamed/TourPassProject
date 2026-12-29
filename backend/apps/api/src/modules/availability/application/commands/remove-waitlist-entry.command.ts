import { Injectable } from '@nestjs/common';
import { DomainError, fieldProblem } from '@tourpass/shared';

import { PrismaService } from '../../../../platform/database/prisma.service.js';
import { RecordAuditCommand } from '../../../audit/index.js';

export interface RemovedEntry {
  id: string;
  status: 'removed';
}

/**
 * Take somebody off a departure's waitlist — `UC-S04`, criterion 4.
 *
 * ## It marks the row `removed` and does not delete it
 *
 * `@@unique([departureId, email])` means **one row per person per departure, ever**, and
 * `JoinWaitlistCommand` revives a `removed` or `expired` entry rather than inserting a second
 * (`TP-47`). Deleting it would undo both halves of that: the same person could be added twice,
 * and the fact that somebody had already been taken off would be gone with the row.
 *
 * It is also the honest answer to what the action is. A planner removing an entry is saying
 * *"this one is not waiting any more"*, not *"this never happened"* — and when the traveller
 * rings back, the row is what says they were on the list and when.
 *
 * ## An entry that has been offered a seat may still be removed
 *
 * It is not a separate case and must not be refused: an offer holds seats, so the one entry a
 * planner most urgently needs to take off is the person who has stopped answering. Clearing
 * `offeredAt`, `offerExpiresAt` and the token hash is what gives the seats back — `seatsLeft`
 * counts a live offer, so leaving them would keep the date reading full with nobody holding it,
 * until `expire-waitlist-offers` caught up a day later.
 *
 * A `booked` entry is refused, and that is the one refusal here: those seats are a booking now,
 * and cancelling a booking is `UC-B13`'s job with a refund attached.
 */
@Injectable()
export class RemoveWaitlistEntryCommand {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: RecordAuditCommand,
  ) {}

  async run(id: string, actor: { id: string; ip?: string | null }): Promise<RemovedEntry> {
    return this.prisma.$transaction(async (tx) => {
      const before = await tx.waitlistEntry.findUnique({
        where: { id },
        select: { status: true, email: true, pax: true, departureId: true },
      });

      if (!before) throw new DomainError('NOT_FOUND', 'No waitlist entry with that id.');

      if (before.status === 'booked') {
        const message = 'That party has booked the trip. Cancel the booking instead.';
        throw new DomainError('VALIDATION_FAILED', message, fieldProblem('entryId', 'entry_booked', message));
      }

      await tx.waitlistEntry.update({
        where: { id },
        data: { status: 'removed', offeredAt: null, offerExpiresAt: null, offerTokenHash: null },
      });

      await this.audit.run(tx, {
        actor: { type: 'staff', id: actor.id },
        // `waitlist-entry`, not `waitlist_entry`: an audit entity is one lower-case word with
        // hyphens and no underscores, and the action has to begin with it, or `UC-S23`'s two
        // filters disagree about where the row is. Caught by the first test to run this path,
        // which is what `assertAuditEntry` promises in its own comment.
        action: 'waitlist-entry.remove',
        entity: 'waitlist-entry',
        entityId: id,
        // The email is the person, so it is `before` and not `after`: the row that remains is the
        // one a planner can look up, and the log says what state it was taken out of.
        before: { status: before.status, pax: before.pax, departureId: before.departureId },
        after: { status: 'removed' },
        ip: actor.ip ?? null,
      });

      return { id, status: 'removed' };
    });
  }
}
