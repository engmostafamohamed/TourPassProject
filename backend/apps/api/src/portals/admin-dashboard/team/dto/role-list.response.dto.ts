import { z } from 'zod';

import type { RoleSummary } from '../../../../modules/iam/index.js';
import { translated } from '../../../../platform/http/index.js';
import { levelsSchema, sectionLevelSchema } from '../../shared/levels.dto.js';

/**
 * One role and what it reaches, for the grid (`UC-S20` criterion 1).
 *
 * `levels` is rebuilt from the role's grants rather than stored (`D37`), so what the editor shows
 * is what the permission guard will compare against — the two cannot disagree.
 */
export const roleSchema = z
  .object({
    id: z.uuid().describe('The role id, which the permissions route takes.'),
    code: z
      .string()
      .describe('The stable name rules are written against. Never renamed.')
      .meta({ example: 'manager' }),
    name: translated.describe('What the role is called, for a person to read.'),
    system: z
      .boolean()
      .describe('A built-in role. The owner is one, and a system role cannot be edited or deleted.'),
    canExport: z.boolean().describe('Whether this role may download data.'),
    canSeeContacts: z.boolean().describe("Whether it may see customers' phone numbers and addresses."),
    levels: levelsSchema.describe('1 view, 2 edit, 3 full, per section. Absent means hidden.'),
    staffCount: z
      .int()
      .nonnegative()
      .describe('How many people hold it, so an editor knows who a change affects.'),
  })
  .meta({
    id: 'Role',
    example: {
      id: '019396aa-0000-7000-8000-000000000002',
      code: 'manager',
      name: { en: 'Manager', ar: 'مدير' },
      system: false,
      canExport: true,
      canSeeContacts: true,
      levels: { team: 2, settings: 1 },
      staffCount: 2,
    },
  });

/**
 * What a section can be granted, sent with the roles so the editor draws real choices.
 *
 * A level only means something if some action in that section needs it (`D37`), so the editor
 * offers what the catalogue has rather than four buttons everywhere: a grid storing a level the
 * database cannot hold would read back as something else the next time it was opened. Today
 * fourteen of the sixteen sections are `[]`, and each module fills its own in as it lands.
 */
export const sectionSchema = z
  .object({
    section: z.string().describe('One of the sixteen parts of the admin.').meta({ example: 'bookings' }),
    levels: z
      .array(sectionLevelSchema)
      .describe('The levels this section can be granted, highest first. Empty means nothing can be.'),
  })
  .meta({ id: 'SectionLevels' });

export const roleListResponseSchema = z
  .object({
    roles: z.array(roleSchema).describe('Every role, by code.'),
    sections: z.array(sectionSchema).describe('What each section can be granted, for the editor.'),
  })
  .meta({ id: 'RoleList' });

export type RoleListResponseDto = z.infer<typeof roleListResponseSchema>;

export const roleListBody = (
  roles: readonly RoleSummary[],
  sections: readonly { section: string; levels: number[] }[],
): RoleListResponseDto =>
  ({
    roles: roles.map((role) => ({ ...role })),
    sections: sections.map((entry) => ({ ...entry })),
  }) as RoleListResponseDto;
