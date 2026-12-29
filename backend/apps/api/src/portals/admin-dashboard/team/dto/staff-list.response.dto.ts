import { z } from 'zod';

import type { StaffListEntry } from '../../../../modules/iam/index.js';
import { translated } from '../../../../platform/http/index.js';
import { levelsSchema } from '../../shared/levels.dto.js';

/**
 * One colleague, as the staff list shows them (`UC-S20`).
 *
 * **What is not here is the point.** No `passwordHash`, no `totpSecretEncrypted`, no session
 * token — and not stripped on the way out: `ListStaffQuery` never selects them. A DTO schema is
 * documentation and not a serializer, which the `#45` review found out when the public quote
 * published every add-on's cost.
 */
export const staffEntrySchema = z
  .object({
    id: z.uuid().describe('The staff id, which every other staff route takes.'),
    name: z.string().describe('What to call them.'),
    email: z.string().describe('Lower-cased, the one spelling the account is held under.'),
    status: z
      .enum(['invited', 'active', 'locked', 'disabled'])
      .describe(
        'invited: sent a link and has not finished setting up, so cannot sign in. active: can ' +
          'sign in. locked: five wrong passwords, and an owner clears it. disabled: has left.',
      ),
    roleCode: z.string().describe('Which role they hold.').meta({ example: 'manager' }),
    roleName: translated.describe('What the role is called, for a person to read.'),
    levels: levelsSchema.describe('What their role reaches: 1 view, 2 edit, 3 full, per section.'),
    twoFactorOn: z.boolean().describe('Whether an authenticator is set up. The secret itself is never sent.'),
    lastLoginAt: z.string().nullable().describe('When they last signed in. Null if they never have.'),
    createdAt: z.string().describe('When the account was made.'),
  })
  .meta({
    id: 'StaffMember',
    example: {
      id: '019396aa-0000-7000-8000-000000000001',
      name: 'Omar Hassan',
      email: 'omar@tourpass.com',
      status: 'active',
      roleCode: 'manager',
      roleName: { en: 'Manager', ar: 'مدير' },
      levels: { team: 2, settings: 1 },
      twoFactorOn: true,
      lastLoginAt: '2026-12-28T09:12:00.000Z',
      createdAt: '2026-11-02T08:00:00.000Z',
    },
  });

export const staffListResponseSchema = z
  .object({ staff: z.array(staffEntrySchema).describe('Everybody on the team, oldest first.') })
  .meta({ id: 'StaffList' });

export type StaffListResponseDto = z.infer<typeof staffListResponseSchema>;

/** Dates are not JSON; the rest of the entry already is. */
export const staffListBody = (staff: readonly StaffListEntry[]): StaffListResponseDto => ({
  staff: staff.map((entry) => ({
    ...entry,
    lastLoginAt: entry.lastLoginAt?.toISOString() ?? null,
    createdAt: entry.createdAt.toISOString(),
  })),
});
