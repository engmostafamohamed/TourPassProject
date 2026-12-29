import { Injectable } from '@nestjs/common';
import { type Section, type Translated, translatedOf } from '@tourpass/shared';

import { type GrantedLevel, levelsOf } from '../../../../platform/auth/role-levels.js';
import { PrismaService } from '../../../../platform/database/prisma.service.js';
import type { StaffStatusName } from '../../domain/lockout.js';

/**
 * Everybody on the team, for the staff list (`UC-S20`).
 *
 * **What is not in this shape is the point.** There is no `passwordHash`, no
 * `totpSecretEncrypted` and no session token — not stripped on the way out, but never selected.
 * The `#45` review found the public quote publishing `costMinor` because a DTO schema is
 * documentation and not a serializer: the only reliable way to keep a secret out of a response
 * is for the query never to have read it.
 *
 * `twoFactorOn` is a yes or no, which an owner needs in order to chase the person who has not
 * finished setting it up. The secret itself stays in the column.
 */
export interface StaffListEntry {
  id: string;
  name: string;
  email: string;
  status: StaffStatusName;
  roleCode: string;
  roleName: Translated;
  levels: Partial<Record<Section, GrantedLevel>>;
  twoFactorOn: boolean;
  lastLoginAt: Date | null;
  createdAt: Date;
}

@Injectable()
export class ListStaffQuery {
  constructor(private readonly prisma: PrismaService) {}

  async run(): Promise<StaffListEntry[]> {
    const rows = await this.prisma.staff.findMany({
      select: {
        id: true,
        name: true,
        email: true,
        status: true,
        twoFactorOn: true,
        lastLoginAt: true,
        createdAt: true,
        role: {
          select: {
            code: true,
            name: true,
            permissions: { select: { permissionCode: true, level: true } },
          },
        },
      },
      // Oldest first, so the list reads as the team grew and does not reshuffle when somebody
      // signs in. A page that reorders itself under the reader is a page nobody can scan.
      orderBy: { createdAt: 'asc' },
    });

    return rows.map((row) => ({
      id: row.id,
      name: row.name,
      email: row.email,
      status: row.status,
      roleCode: row.role.code,
      roleName: translatedOf(row.role.name),
      levels: levelsOf(row.role.permissions),
      twoFactorOn: row.twoFactorOn,
      lastLoginAt: row.lastLoginAt,
      createdAt: row.createdAt,
    }));
  }
}
