import { Injectable } from '@nestjs/common';
import { DomainError, fieldProblem } from '@tourpass/shared';

import { levelsOf, type RoleGrant } from '../../../../platform/auth/index.js';
import { PrismaService } from '../../../../platform/database/prisma.service.js';
import { RecordAuditCommand } from '../../../audit/index.js';
import { OWNER_ROLE_CODE } from '../../domain/role-grid.js';
import { staffActionRefusal, updateProblem } from '../../domain/team.js';
import { countActiveOwners } from '../queries/active-owners.js';

export interface UpdateStaffInput {
  name?: string;
  roleId?: string;
  /** Clears a lock. Only `locked → active`; it is not a way to re-enable somebody who left. */
  unlock?: boolean;
}

/**
 * Changing a colleague's name, role or lock (`UC-S20`).
 *
 * The rules are `domain/team.ts`'s and the reasons are there. What this command adds is the one
 * thing a pure function cannot do: **counting the owners inside the same transaction as the
 * write**. Two requests each moving a different one of the last two owners off the role would
 * both pass a check made beforehand, and the back office would end with nobody who can administer
 * it — the one state with no way back.
 *
 * **Unlocking is not re-enabling.** A locked account is somebody who mistyped their password five
 * times, and clearing it is routine; a disabled account is somebody who left. Folding the two into
 * one "status" field is how a departed colleague gets let back in by a click meant to help a
 * forgetful one.
 */
@Injectable()
export class UpdateStaffCommand {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: RecordAuditCommand,
  ) {}

  async run(
    staffId: string,
    input: UpdateStaffInput,
    actor: { id: string; ip?: string | null },
  ): Promise<void> {
    await this.prisma.$transaction(async (tx) => {
      const target = await tx.staff.findUnique({
        where: { id: staffId },
        select: { id: true, name: true, status: true, role: { select: { id: true, code: true } } },
      });

      if (!target) throw new DomainError('NOT_FOUND', 'No staff member with that id.');

      // The grids, not only the codes: what stops a role being handed out is that it reaches
      // further than the person handing it out, which no permission can express.
      const me = await tx.staff.findUniqueOrThrow({
        where: { id: actor.id },
        select: {
          role: { select: { code: true, permissions: { select: { permissionCode: true, level: true } } } },
        },
      });

      const nextRole = input.roleId
        ? await tx.role.findUnique({
            where: { id: input.roleId },
            select: { id: true, code: true, permissions: { select: { permissionCode: true, level: true } } },
          })
        : // Unchanged: the role it already holds, whose grid is by definition not above the
          // actor's, because somebody already put them on it.
          { ...target.role, permissions: [] as RoleGrant[] };

      if (!nextRole) {
        throw new DomainError(
          'VALIDATION_FAILED',
          'That role does not exist.',
          fieldProblem('roleId', 'unknown_role', 'That role does not exist.'),
        );
      }

      const problem = updateProblem(
        {
          id: actor.id,
          isOwner: me.role.code === OWNER_ROLE_CODE,
          grid: levelsOf(me.role.permissions),
        },
        { id: target.id, roleCode: target.role.code, status: target.status },
        { roleCode: nextRole.code, grid: levelsOf(nextRole.permissions) },
        await countActiveOwners(tx),
      );

      if (problem) throw staffActionRefusal(problem);

      if (input.unlock === true && target.status !== 'locked') {
        throw new DomainError('VALIDATION_FAILED', 'That account is not locked.');
      }

      const after = {
        name: input.name?.trim() ?? target.name,
        roleId: nextRole.id,
        ...(input.unlock === true ? { status: 'active' as const, failedSignIns: 0 } : {}),
      };

      await tx.staff.update({ where: { id: staffId }, data: after });

      await this.audit.run(tx, {
        actor: { type: 'staff', id: actor.id },
        action: input.unlock === true ? 'staff.unlock' : 'staff.update',
        entity: 'staff',
        entityId: staffId,
        before: { name: target.name, roleCode: target.role.code, status: target.status },
        after: {
          name: after.name,
          roleCode: nextRole.code,
          ...(input.unlock === true ? { status: 'active' } : {}),
        },
        ip: actor.ip ?? null,
      });
    });
  }
}
