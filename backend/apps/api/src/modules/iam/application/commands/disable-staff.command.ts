import { Injectable } from '@nestjs/common';
import { DomainError } from '@tourpass/shared';

import { SessionService } from '../../../../platform/auth/index.js';
import { PrismaService } from '../../../../platform/database/prisma.service.js';
import { RecordAuditCommand } from '../../../audit/index.js';
import { disableProblem, staffActionRefusal } from '../../domain/team.js';
import { countActiveOwners } from '../queries/active-owners.js';

/**
 * Somebody leaves (`UC-S20` criterion 3, `TP-72`).
 *
 * **The status change and the end of every session are one transaction**, which is the whole
 * criterion: *"the owner disables them and all their sessions end"*. A disabled colleague whose
 * cookie still works is not disabled, and the window between two statements is exactly as long
 * as whatever goes wrong in it.
 *
 * `revokeAllFor` is the same call `TP-425` makes on a password reset. `TP-95` wrote it with the
 * comment *"called when a password changes"* a fortnight before anything called it at all.
 *
 * **It is not a delete.** The row is what every `ProgrammeRevision`, `BookingNote` and recorded
 * `Payment` points at, and an audit log whose actor has vanished says less than one whose actor
 * is a name nobody can sign in as. There is deliberately no "remove" here, although the prototype
 * has one: ours would have to decide what happens to all of that, and nothing has asked.
 */
@Injectable()
export class DisableStaffCommand {
  constructor(
    private readonly prisma: PrismaService,
    private readonly sessions: SessionService,
    private readonly audit: RecordAuditCommand,
  ) {}

  async run(staffId: string, actor: { id: string; ip?: string | null }): Promise<{ sessionsEnded: number }> {
    return this.prisma.$transaction(async (tx) => {
      const target = await tx.staff.findUnique({
        where: { id: staffId },
        select: { id: true, name: true, status: true, role: { select: { code: true } } },
      });

      if (!target) throw new DomainError('NOT_FOUND', 'No staff member with that id.');

      const problem = disableProblem(
        actor,
        { id: target.id, roleCode: target.role.code, status: target.status },
        await countActiveOwners(tx),
      );

      if (problem) throw staffActionRefusal(problem);

      await tx.staff.update({ where: { id: staffId }, data: { status: 'disabled' } });

      const sessionsEnded = await this.sessions.revokeAllFor('staff', staffId, tx);

      await this.audit.run(tx, {
        actor: { type: 'staff', id: actor.id },
        action: 'staff.disable',
        entity: 'staff',
        entityId: staffId,
        before: { status: target.status },
        after: { status: 'disabled', sessionsEnded },
        ip: actor.ip ?? null,
      });

      return { sessionsEnded };
    });
  }
}
