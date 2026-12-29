import { authControllerSignInWithPassword, authControllerVerifyCode } from '@tourpass/api-client/admin';
import type { StaffSignIn, StaffTwoFactor, StartedStaffSignIn } from '@tourpass/api-client/admin/models';
import {
  AuthControllerSignInWithPasswordBody,
  AuthControllerVerifyCodeBody,
} from '@tourpass/api-client/admin/zod';

import type { StaffSession } from './session';

/**
 * What this feature asks of the API: two steps, because the code is required **before** access.
 *
 * Every call and every schema is generated from the contract, so the only thing this file adds
 * is a name a reader of the screen recognises.
 */

/** Step one: the email and the password. */
export type StaffSignInValues = StaffSignIn;

export const staffSignInSchema = AuthControllerSignInWithPasswordBody;

/**
 * Checks the password.
 *
 * **It does not sign anybody in** when the account has a second factor: it answers a challenge,
 * which step two spends. `next` is what the screen switches on, and `done` is an account with no
 * second factor — already signed in by this call, because there is nothing further to ask.
 */
export async function startStaffSignIn(values: StaffSignInValues): Promise<StartedStaffSignIn> {
  return authControllerSignInWithPassword(values);
}

/** Step two: the challenge from step one, and the six digits. */
export type TwoFactorValues = StaffTwoFactor;

export const twoFactorSchema = AuthControllerVerifyCodeBody;

/**
 * Spends the code and starts the session.
 *
 * The session arrives as an `httpOnly` cookie the browser keeps by itself; nothing is returned
 * for a page to hold on to, and nothing should be — a copy of who is signed in, kept in the page,
 * is a copy that is wrong the moment the session is revoked from another device.
 */
export async function completeStaffSignIn(values: TwoFactorValues): Promise<StaffSession> {
  return authControllerVerifyCode(values);
}
