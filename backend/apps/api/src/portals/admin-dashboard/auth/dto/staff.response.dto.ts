import { z } from 'zod';

import { translated } from '../../../../platform/http/index.js';
import { levelsSchema } from '../../shared/levels.dto.js';

import type { StaffProfile } from '../../../../modules/iam/index.js';

/**
 * Who this cookie belongs to, and what their role lets them open.
 *
 * `levels` is the answer `UC-S01` criterion 3 is drawn from: the dashboard's menu shows a section
 * only when this map holds it. **The server decides it**, as it decides every permission — a
 * frontend that worked out its own menu from a role's *name* would be a second opinion about
 * access, and the first one to go stale when `TP-72` edits a role.
 *
 * A section the role cannot reach is **absent**, not `0`. Hidden is the absence of a level, and a
 * zero in the map would read as a level somebody holds.
 */
export const staffResponseSchema = z
  .object({
    id: z.uuid().describe("The staff member's own id."),
    name: z.string().describe('What to call them, as the back office shows it.'),
    email: z.string().describe('Lower-cased, which is the one spelling the account is held under.'),
    roleCode: z
      .string()
      .describe('Which role they hold: owner, manager, planner, finance, support, and the rest.')
      .meta({ example: 'manager' }),
    // The name is **data**, not interface copy. `roles.name` is a translated column, so a role an
    // owner creates in `TP-72` arrives with its own name in both languages — where a catalogue of
    // nine labels in the dashboard would have nothing to show for a tenth role.
    roleName: translated.describe('What the role is called, for a person to read.'),
    levels: levelsSchema
      .describe('1 view, 2 edit, 3 full, per section. A section they cannot reach is not a key here.')
      .meta({ example: { bookings: 2, programmes: 1 } }),
    twoFactorOn: z.boolean().describe('Whether this account requires a code as well as a password.'),
    lastLoginAt: z
      .string()
      .nullable()
      .describe('When they last signed in, before this one. Null for a first sign-in.'),
  })
  .meta({
    id: 'Staff',
    example: {
      id: '019396aa-0000-7000-8000-000000000001',
      name: 'Omar Hassan',
      email: 'omar@tourpass.com',
      roleCode: 'manager',
      roleName: { en: 'Manager', ar: 'مدير' },
      levels: { bookings: 2, programmes: 1 },
      twoFactorOn: true,
      lastLoginAt: '2026-12-28T09:12:00.000Z',
    },
  });

export type StaffResponseDto = z.infer<typeof staffResponseSchema>;

/** A `Date` is not JSON; everything else about the profile already is. */
export const staffBody = (profile: StaffProfile): StaffResponseDto => ({
  ...profile,
  lastLoginAt: profile.lastLoginAt?.toISOString() ?? null,
});
