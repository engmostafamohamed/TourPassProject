import {
  authControllerAskForResetCode,
  authControllerSetNewPassword,
  authControllerSignInWithPassword,
} from '@tourpass/api-client/client';
import type { RequestPasswordReset, ResetPassword, SignIn } from '@tourpass/api-client/client/models';
import {
  AuthControllerAskForResetCodeBody,
  AuthControllerSetNewPasswordBody,
  AuthControllerSignInWithPasswordBody,
  authControllerSetNewPasswordBodyPasswordMin,
} from '@tourpass/api-client/client/zod';

import type { Session } from '@/platform/auth/session';

/**
 * What this feature asks of the API.
 *
 * Every one of these is generated from the contract, so the only thing this file adds is a name
 * a reader of the screen recognises. `D36` and `D44`: a password is the one method `v1.0.0` has
 * — the magic link and the OTP wait for `D15` to choose how an email is sent.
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

/** The address to send a reset code to (`TP-425`). */
export type ForgotPasswordValues = RequestPasswordReset;

export const forgotPasswordSchema = AuthControllerAskForResetCodeBody;

/**
 * Asks for a six-digit code.
 *
 * **It answers 204 whatever happens** — an address with no account, a blocked account and a
 * customer who has already asked three times all look the same from here, because any difference
 * would turn this form into a way of asking which addresses have booked a trip to Egypt (Law 151
 * of 2020). So the screen afterwards says *if* that address has an account, never *we have sent*.
 */
export async function askForResetCode(values: ForgotPasswordValues): Promise<void> {
  await authControllerAskForResetCode(values);
}

/** The address, the code from the email, and the password to use from now on. */
export type ResetPasswordValues = ResetPassword;

export const resetPasswordSchema = AuthControllerSetNewPasswordBody;

/** The shortest password the server will take, from the contract (`8` today). */
export const PASSWORD_MIN_LENGTH = authControllerSetNewPasswordBodyPasswordMin;

/**
 * Spends the code and sets the password.
 *
 * It starts no session and revokes every one that existed, this browser's included — so the
 * screen afterwards is "sign in with it", not a dashboard.
 */
export async function setNewPassword(values: ResetPasswordValues): Promise<void> {
  await authControllerSetNewPassword(values);
}
