import { z } from 'zod';

import type { StartedSignIn } from '../../../../modules/iam/index.js';

/**
 * What the password step answers with — and **never a session**.
 *
 * `next` is what the page switches on, and it has two values because an account with no second
 * factor is already signed in by the time this body is written while one with a second factor is
 * not. A single shape with a nullable token is the version where somebody forgets to check.
 *
 * The token is answered once, in this body, and stored nowhere else. It is not a cookie: it is
 * not a credential for anything but the next request, and a cookie would be sent with every
 * request a browser makes for the next five minutes.
 */
export const startedSignInResponseSchema = z
  .object({
    next: z
      .enum(['verify', 'done'])
      .describe(
        '`verify` when a 6-digit code is required before access, which is what two-step sign-in ' +
          'means. `done` when the session has already been started and the cookie is set.',
      ),
    challengeToken: z
      .string()
      .nullable()
      .describe('Send this back to `POST /auth/verify` with the code. Null when `next` is `done`.'),
    minutesValid: z
      .number()
      .int()
      .nullable()
      .describe('How long the challenge lasts, so the form can say so. Null when `next` is `done`.'),
  })
  .meta({
    id: 'StartedStaffSignIn',
    example: { next: 'verify', challengeToken: 'u3Jq…', minutesValid: 5 },
  });

export type StartedSignInResponseDto = z.infer<typeof startedSignInResponseSchema>;

/**
 * The one place the command's two shapes become the one body.
 *
 * Here rather than in the controller because it is the only thing in this file that could drift
 * from the command, and `@tourpass/shared` has no opinion about HTTP.
 */
export const startedSignInBody = (started: StartedSignIn): StartedSignInResponseDto =>
  started.next === 'verify'
    ? { next: 'verify', challengeToken: started.challengeToken, minutesValid: started.minutesValid }
    : { next: 'done', challengeToken: null, minutesValid: null };
