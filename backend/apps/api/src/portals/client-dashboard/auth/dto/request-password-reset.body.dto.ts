import { z } from 'zod';

/**
 * What `POST /auth/password-reset` takes: an address, and nothing else.
 *
 * No name, no booking reference and no "are you sure". Anything extra here would be another
 * thing a stranger could try an address against, and the endpoint deliberately answers the same
 * way whatever it is given (`UC-B16`).
 */
export const requestPasswordResetBodySchema = z
  .object({
    // `z.email()` for the same reason as the sign-in body: a pipe's input schema is a bare
    // string, so the contract would stop saying `format: email`. Case is folded by the module.
    email: z
      .email('That is not an email address.')
      .describe(
        'The address of the account. Case does not matter; the reply is the same whether or not it has one.',
      )
      .meta({ example: 'nour@example.com' }),
  })
  .meta({ id: 'RequestPasswordReset' });

export type RequestPasswordResetBodyDto = z.infer<typeof requestPasswordResetBodySchema>;
