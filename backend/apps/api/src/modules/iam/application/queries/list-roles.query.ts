import { Injectable } from '@nestjs/common';
import { type Section, type Translated, translatedOf } from '@tourpass/shared';

import { type GrantedLevel, levelsOf } from '../../../../platform/auth/role-levels.js';
import { PrismaService } from '../../../../platform/database/prisma.service.js';

/**
 * The roles and what each one reaches, for the grid (`UC-S20` criterion 1).
 *
 * `levels` is rebuilt from the grants rather than stored, which is `D37`'s whole arrangement:
 * the rows are the truth and the grid is a reading of them, so the editor cannot show a number
 * the guard disagrees with.
 *
 * `staffCount` is here because it is the question an owner asks before editing a role — a grid
 * change is a change to everybody holding it, and the screen should say how many that is.
 */
export interface RoleSummary {
  id: string;
  code: string;
  name: Translated;
  /** A system role may not be edited or deleted. The owner is the one that matters. */
  system: boolean;
  canExport: boolean;
  canSeeContacts: boolean;
  levels: Partial<Record<Section, GrantedLevel>>;
  staffCount: number;
}

@Injectable()
export class ListRolesQuery {
  constructor(private readonly prisma: PrismaService) {}

  async run(): Promise<RoleSummary[]> {
    const roles = await this.prisma.role.findMany({
      select: {
        id: true,
        code: true,
        name: true,
        system: true,
        canExport: true,
        canSeeContacts: true,
        permissions: { select: { permissionCode: true, level: true } },
        _count: { select: { staff: true } },
      },
      orderBy: { code: 'asc' },
    });

    return roles.map((role) => ({
      id: role.id,
      code: role.code,
      name: translatedOf(role.name),
      system: role.system,
      canExport: role.canExport,
      canSeeContacts: role.canSeeContacts,
      levels: levelsOf(role.permissions),
      staffCount: role._count.staff,
    }));
  }
}
