import { Injectable } from '@nestjs/common';
import { DomainError, type Section, type Translated, translatedOf } from '@tourpass/shared';

import { type GrantedLevel, levelsOf } from '../../../../platform/auth/role-levels.js';
import { PrismaService } from '../../../../platform/database/prisma.service.js';

/**
 * The signed-in staff member, as the dashboard needs them.
 *
 * `levels` is what `UC-S01` criterion 3 — *"the menu shows only the sections their role
 * allows"* — is drawn from. It is the same grid the permission guard compares against
 * (`D37`), computed from the role's grants rather than from the role's **name**: a role somebody
 * edits in `TP-72` has to change the menu without a deploy.
 *
 * **The role's name travels with its code, because `roles.name` is a translated column.** A
 * dashboard holding its own list of nine role labels would have nothing to show for a tenth role
 * an owner creates in `TP-72` — and the schema has always expected the name to be data: `code`
 * is what rules are written against, `name` is what a person reads.
 */
export interface StaffProfile {
  id: string;
  name: string;
  email: string;
  roleCode: string;
  /** What the role is called, as the database holds it. `code` is for rules; this is for people. */
  roleName: Translated;
  /** Only the sections this role reaches at all. A section with no access is absent, not 0. */
  levels: Partial<Record<Section, GrantedLevel>>;
  twoFactorOn: boolean;
  lastLoginAt: Date | null;
}

@Injectable()
export class MeQuery {
  constructor(private readonly prisma: PrismaService) {}

  async run(staffId: string): Promise<StaffProfile> {
    const staff = await this.prisma.staff.findUnique({
      where: { id: staffId },
      select: {
        id: true,
        name: true,
        email: true,
        twoFactorOn: true,
        lastLoginAt: true,
        role: {
          select: {
            code: true,
            name: true,
            permissions: { select: { permissionCode: true, level: true } },
          },
        },
      },
    });

    // Only reachable if the row went away between the session being read and this query, which
    // `TP-72`'s "remove a staff member" can do. A 404 is honest; an empty profile is not.
    if (!staff) throw new DomainError('NOT_FOUND', 'That staff account no longer exists.');

    return {
      id: staff.id,
      name: staff.name,
      email: staff.email,
      roleCode: staff.role.code,
      roleName: translatedOf(staff.role.name),
      levels: levelsOf(staff.role.permissions),
      twoFactorOn: staff.twoFactorOn,
      lastLoginAt: staff.lastLoginAt,
    };
  }
}
