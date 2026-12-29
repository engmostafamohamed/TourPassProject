import { Injectable } from '@nestjs/common';
import { DomainError, fieldProblem } from '@tourpass/shared';

import { levelsOf } from '../../../../platform/auth/index.js';
import { PrismaService } from '../../../../platform/database/prisma.service.js';
import { RecordAuditCommand } from '../../../audit/index.js';
import { grantsFor, gridFrom, type GridProblem, gridProblem } from '../../domain/role-grid.js';

/**
 * Storing an edited role grid (`UC-S20` criterion 1, `TP-72`).
 *
 * ## The editor's own grid is read inside the transaction
 *
 * `gridProblem` enforces the prototype's `aclWithin` — *"nobody gives more than they have"* —
 * and it can only do that against what the editor holds **now**. Reading it beforehand would let
 * two requests chain: one grants a role an extra section, somebody holding that role then grants
 * it to another, and the check each one passed was true when it was made.
 *
 * ## It replaces the rows rather than merging them
 *
 * A grid is the whole statement of what a role may do, so a section left out of it means hidden
 * and has to leave no row behind. Deleting and inserting inside one transaction is also the only
 * version where a reader never sees a role half-way between two grids.
 *
 * ## The audit row carries both grids
 *
 * `UC-S23` asks what changed, and for this action the answer is a before and an after that a
 * person can compare — which is also the only record of who widened a role, and by how much.
 */
@Injectable()
export class SetRolePermissionsCommand {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: RecordAuditCommand,
  ) {}

  async run(
    roleId: string,
    wanted: Readonly<Record<string, number>>,
    actor: { id: string; ip?: string | null },
  ): Promise<void> {
    await this.prisma.$transaction(async (tx) => {
      const role = await tx.role.findUnique({
        where: { id: roleId },
        select: {
          id: true,
          code: true,
          system: true,
          permissions: { select: { permissionCode: true, level: true } },
        },
      });

      if (!role) throw new DomainError('NOT_FOUND', 'No role with that id.');

      const me = await tx.staff.findUniqueOrThrow({
        where: { id: actor.id },
        select: { role: { select: { permissions: { select: { permissionCode: true, level: true } } } } },
      });

      const problem = gridProblem(wanted, levelsOf(me.role.permissions), role);
      if (problem) throw refusal(problem.problem, problem.section);

      const before = levelsOf(role.permissions);
      const grid = gridFrom(wanted);

      await tx.rolePermission.deleteMany({ where: { roleId } });
      await tx.rolePermission.createMany({
        data: grantsFor(grid).map((grant) => ({ roleId, ...grant })),
      });

      await this.audit.run(tx, {
        actor: { type: 'staff', id: actor.id },
        action: 'role.permissions',
        entity: 'role',
        entityId: roleId,
        before: { code: role.code, levels: before },
        after: { code: role.code, levels: grid },
        ip: actor.ip ?? null,
      });
    });
  }
}

/** One refusal per rule. No `default`, so a fifth problem fails to compile (`D51`). */
function refusal(problem: GridProblem, section?: string): DomainError {
  switch (problem) {
    case 'role_is_system':
      return new DomainError('FORBIDDEN', 'That role is built in and cannot be changed.');
    case 'unknown_section':
      return new DomainError(
        'VALIDATION_FAILED',
        'That is not a part of the admin.',
        fieldProblem(`levels.${section ?? ''}`, 'unknown_section', 'No such section.'),
      );
    case 'above_section_cap':
      return new DomainError(
        'VALIDATION_FAILED',
        'That part of the admin does not go that high.',
        fieldProblem(`levels.${section ?? ''}`, 'above_section_cap', 'There is nothing to change here.'),
      );
    case 'above_your_own_level':
      return new DomainError(
        'FORBIDDEN',
        'You cannot grant more than you hold yourself.',
        fieldProblem(
          `levels.${section ?? ''}`,
          'above_your_own_level',
          'You do not have that much access here.',
        ),
      );
  }
}
