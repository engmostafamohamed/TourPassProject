/** Everything outside this module may use, and nothing else. */
export { IamModule } from './iam.module.js';
export {
  StartStaffSignInCommand,
  type SignInContext,
  type StartedSignIn,
} from './application/commands/start-staff-sign-in.command.js';
export {
  CompleteStaffSignInCommand,
  type SecondFactor,
  type VerifiedStaff,
} from './application/commands/complete-staff-sign-in.command.js';
export { MeQuery, type StaffProfile } from './application/queries/me.query.js';
// `UC-S01`'s numbers, so the endpoint's description, the form's hint and the rules that enforce
// them cannot drift — the same reason `SIGN_IN_LIMITS` is exported from `modules/customers`.
export { CHALLENGE_MAX_ATTEMPTS, CHALLENGE_MINUTES } from './domain/challenge.js';
export { MAX_FAILED_SIGN_INS } from './domain/lockout.js';
export {
  TOTP_DIGITS,
  TOTP_PERIOD_SECONDS,
  isTotpCode,
  newTotpSecret,
  // The code an app would be showing right now. Exported because the only honest way to test a
  // sign-in is to type the code a real authenticator would — a fixed string would test nothing
  // but the comparison, and this is how `staff-sign-in.int-spec.ts` signs anybody in.
  totpCodeFor,
  totpUri,
} from './domain/totp.js';
