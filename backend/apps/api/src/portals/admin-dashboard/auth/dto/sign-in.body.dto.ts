import { z } from 'zod';

/**
 * What `POST /auth/sign-in` takes: the first of the two steps.
 *
 * The same shape and the same deliberate absence of rules as the client dashboard's: a length or
 * a pattern check on the password of an **existing** account refuses it before it is even
 * compared, and the account was made under whatever rule was in force the day it was made.
 */
export const staffSignInBodySchema = z
  .object({
    email: z
      .email('That is not an email address.')
      .describe('The work address the account was created with. Case does not matter.')
      .meta({ example: 'omar@tourpass.com' }),
    password: z
      .string()
      .min(1, 'Enter your password.')
      .describe('The password, as typed. Never logged and never returned.')
      .meta({ example: 'the nile is long' }),
  })
  .meta({ id: 'StaffSignIn' });

export type StaffSignInBodyDto = z.infer<typeof staffSignInBodySchema>;
