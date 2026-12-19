import { authControllerSignInWithPassword } from '@tourpass/api-client/client';
import type { SignIn } from '@tourpass/api-client/client/models';
import { AuthControllerSignInWithPasswordBody } from '@tourpass/api-client/client/zod';

import type { Session } from '@/platform/auth/session';

/**
 * What this feature asks of the API.
 *
 * Both of these are generated from the contract, so the only thing this file adds is a name a
 * reader of the screen recognises. `D36` and `D44`: a password is the one method `v1.0.0` has —
 * the magic link and the OTP wait for `D15` to choose how an email is sent.
 */

/** The values the form collects, from the contract rather than written again here. */
export type SignInValues = SignIn;

/** The schema the server validates the body against, which is the one the form checks. */
export const signInSchema = AuthControllerSignInWithPasswordBody;

/**
 * Signs in and returns the customer.
 *
 * The session arrives as an `httpOnly` cookie the browser stores by itself; nothing is returned
 * for a page to keep, and nothing should be — a copy of who is signed in, held in the page, is a
 * copy that is wrong the moment the session is revoked from another device (`TP-424`).
 */
export async function signInWithPassword(values: SignInValues): Promise<Session> {
  return authControllerSignInWithPassword(values);
}
