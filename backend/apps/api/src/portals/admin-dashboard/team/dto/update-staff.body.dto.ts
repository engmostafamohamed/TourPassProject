import { z } from 'zod';

import { gridBodySchema } from '../../shared/levels.dto.js';

/** Changing a colleague's name, role, or clearing a lock (`UC-S20`). */
export const updateStaffBodySchema = z
  .object({
    name: z.string().trim().min(2).max(120).optional().describe('A new name. Left out, it is unchanged.'),
    roleId: z.uuid().optional().describe('A new role. Left out, it is unchanged.'),
    unlock: z
      .boolean()
      .optional()
      .describe(
        'Clears a lock from five wrong passwords and lets them sign in again. It is not a way ' +
          'to re-enable somebody who has left: a disabled account is refused.',
      ),
  })
  .meta({ id: 'UpdateStaff', example: { roleId: '019396aa-0000-7000-8000-000000000002' } });

export type UpdateStaffBodyDto = z.infer<typeof updateStaffBodySchema>;

/**
 * A whole grid, replacing whatever the role held (`UC-S20` criterion 1).
 *
 * The body is the **complete** statement of what the role may do: a section left out means hidden,
 * and `0` means the same. Merging instead would make "take this away" impossible to express.
 */
export const roleLevelsBodySchema = z
  .object({
    levels: gridBodySchema
      .describe('0 hidden, 1 view, 2 edit, 3 full. A section left out is hidden too.')
      .meta({ example: { bookings: 2, team: 1 } }),
  })
  .meta({ id: 'RoleLevels' });

export type RoleLevelsBodyDto = z.infer<typeof roleLevelsBodySchema>;

export const disabledResponseSchema = z
  .object({
    sessionsEnded: z
      .int()
      .nonnegative()
      .describe('How many live sessions were signed out, which is the criterion in one number.'),
  })
  .meta({ id: 'DisabledStaff' });

export type DisabledResponseDto = z.infer<typeof disabledResponseSchema>;
