import { z } from 'zod';

/**
 * What `POST /auth/sign-in` takes.
 *
 * Deliberately not validated beyond "there is something here". A length or a pattern check on
 * the password of an *existing* account refuses it before the password is even compared — and
 * the account was made under whatever rule was in force the day it was made. The rule for a new
 * password belongs to the step that sets one, which is `/auth/register` and the reset flow.
 */
export const signInBodySchema = z
  .object({
    // `z.email()` and not `z.string().trim().pipe(z.email())`, which would accept a pasted
    // leading space: a pipe's *input* schema is a bare string, so the contract would stop saying
    // `format: email` and stop carrying the pattern — and what the contract says is the whole
    // point of writing these schemas here. A surrounding space is a 422 naming this field, which
    // a form shows under the input. Case is the one that matters, and the module folds it
    // (`domain/email.ts`): without that, `Nour@` and `nour@` would be two accounts.
    email: z
      .email('That is not an email address.')
      .describe('The address the account was created with. Case does not matter.')
      .meta({ example: 'nour@example.com' }),
    password: z
      .string()
      .min(1, 'Enter your password.')
      .describe('The password, as typed. Never logged and never returned.')
      .meta({ example: 'the nile is long' }),
  })
  .meta({ id: 'SignIn' });

export type SignInBodyDto = z.infer<typeof signInBodySchema>;
