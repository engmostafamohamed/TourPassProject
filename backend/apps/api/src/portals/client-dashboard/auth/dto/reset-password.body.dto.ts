import { z } from 'zod';

import {
  MAX_PASSWORD_LENGTH,
  MIN_PASSWORD_LENGTH,
  RESET_CODE_LENGTH,
} from '../../../../modules/customers/index.js';

/**
 * What `POST /auth/password-reset/confirm` takes: the address, the code and the new password.
 *
 * The address is sent again rather than remembered in a cookie, because the code arrives in an
 * email that may be read on another device from the one that asked — a phone opens the mailbox,
 * a laptop has the form. A flow that only worked in the browser that started it would send a
 * customer back to the beginning for doing the ordinary thing.
 *
 * The bounds come from `modules/customers`, not from numbers written again here: the DTO that
 * refuses a short password and the rule that refuses it have to agree, and the rule is the one
 * that also runs for the account created at the end of a booking (`D38`).
 */
export const resetPasswordBodySchema = z
  .object({
    email: z
      .email('That is not an email address.')
      .describe('The address the code was sent to.')
      .meta({ example: 'nour@example.com' }),
    code: z
      .string()
      .regex(
        new RegExp(`^\\d{${String(RESET_CODE_LENGTH)}}$`),
        `The code is ${String(RESET_CODE_LENGTH)} digits.`,
      )
      // A string and not a number, because the leading zero is part of it: `004271` is a code and
      // `4271` is a different one, and JSON would quietly drop the zeros.
      .describe(`The ${String(RESET_CODE_LENGTH)} digits from the email, leading zeros included.`)
      .meta({ example: '004271' }),
    password: z
      .string()
      .min(MIN_PASSWORD_LENGTH, `At least ${String(MIN_PASSWORD_LENGTH)} characters.`)
      .max(MAX_PASSWORD_LENGTH, `At most ${String(MAX_PASSWORD_LENGTH)} characters.`)
      .describe('The new password. Never logged and never returned.')
      .meta({ example: 'the nile is long' }),
  })
  .meta({ id: 'ResetPassword' });

export type ResetPasswordBodyDto = z.infer<typeof resetPasswordBodySchema>;
