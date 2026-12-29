import { z } from 'zod';

import { MAX_PASSWORD_LENGTH, MIN_PASSWORD_LENGTH } from '../../../../modules/customers/index.js';
import { TOTP_DIGITS } from '../../../../modules/iam/index.js';

/** Asking somebody to join (`UC-S20` criterion 2). */
export const inviteStaffBodySchema = z
  .object({
    email: z
      .email()
      .max(254)
      .describe('Where the invitation goes. Lower-cased, and it must not already be on the team.'),
    name: z.string().trim().min(2).max(120).describe('What to call them. Shown in the email and the list.'),
    roleId: z.uuid().describe('Which role they join with. It can be changed before they accept.'),
  })
  .meta({
    id: 'InviteStaff',
    example: {
      email: 'mariam@tourpass.com',
      name: 'Mariam Adel',
      roleId: '019396aa-0000-7000-8000-000000000002',
    },
  });

export type InviteStaffBodyDto = z.infer<typeof inviteStaffBodySchema>;

export const invitedResponseSchema = z
  .object({
    staffId: z.uuid().describe('The account that now exists, invited and unable to sign in.'),
    email: z.string().describe('Where the invitation was sent, as it was stored.'),
    expiresAt: z.string().describe('When the link stops working.'),
  })
  .meta({ id: 'InvitedStaff' });

export type InvitedResponseDto = z.infer<typeof invitedResponseSchema>;

/**
 * Finishing an invitation: a password **and** a code, in one request.
 *
 * The secret is handed back rather than looked up, because it was minted when the page was opened
 * and stored nowhere (`AcceptInviteCommand`). The code is what proves it reached an authenticator
 * — without it, "2FA is on" would mean a column was set, not that anybody can produce a code.
 */
export const acceptInviteBodySchema = z
  .object({
    password: z
      .string()
      .min(MIN_PASSWORD_LENGTH)
      .max(MAX_PASSWORD_LENGTH)
      .describe(`At least ${String(MIN_PASSWORD_LENGTH)} characters. Nothing else is asked of it.`),
    totpSecret: z
      .string()
      .min(16)
      .max(64)
      .describe('The secret this page was given. Sent back so the code can be checked against it.'),
    code: z
      .string()
      .regex(new RegExp(`^\\d{${String(TOTP_DIGITS)}}$`, 'u'))
      .describe(`${String(TOTP_DIGITS)} digits from the authenticator, proving the secret was saved.`),
  })
  .meta({
    id: 'AcceptInvite',
    example: { password: 'correct-horse', totpSecret: 'A2KVSF7WCCTPCH6W7MDJMFRXRUJVKRLZ', code: '687909' },
  });

export type AcceptInviteBodyDto = z.infer<typeof acceptInviteBodySchema>;

/** What the acceptance page is given before anybody types. */
export const openInviteResponseSchema = z
  .object({
    staffName: z.string().describe('What to call them, as the person who invited them wrote it.'),
    email: z.string().describe('The address the account is held under. It cannot be changed here.'),
    roleName: z
      .object({ en: z.string(), ar: z.string() })
      .describe('What their role is called, so they know what they are joining as.'),
    totpSecret: z
      .string()
      .describe('A fresh secret, stored nowhere until a code proves it reached an authenticator.'),
    totpUri: z
      .string()
      .describe('The same secret as an `otpauth://` URI, which is what the QR code encodes.'),
  })
  .meta({ id: 'OpenInvite' });

export type OpenInviteResponseDto = z.infer<typeof openInviteResponseSchema>;
