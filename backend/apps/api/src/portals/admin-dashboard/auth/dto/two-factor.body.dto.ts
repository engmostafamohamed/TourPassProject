import { TOTP_DIGITS } from '../../../../modules/iam/index.js';
import { z } from 'zod';

/**
 * What `POST /auth/verify` takes: the challenge from step one, and the six digits.
 *
 * `TOTP_DIGITS` rather than a literal `6`, so the rule that generates a code, the rule that
 * checks one and the schema that refuses a malformed one all read the same number.
 */
export const twoFactorBodySchema = z
  .object({
    challengeToken: z
      .string()
      .min(1, 'This sign-in has expired. Enter your password again.')
      .describe('The token `POST /auth/sign-in` answered with. It is spent by this request.'),
    code: z
      .string()
      .regex(
        new RegExp(`^\\d{${String(TOTP_DIGITS)}}$`, 'u'),
        `Enter the ${String(TOTP_DIGITS)} digits from your app.`,
      )
      .describe('The code showing in the authenticator app right now.')
      .meta({ example: '492013' }),
  })
  .meta({ id: 'StaffTwoFactor' });

export type TwoFactorBodyDto = z.infer<typeof twoFactorBodySchema>;
