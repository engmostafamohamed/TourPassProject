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
export { ListStaffQuery, type StaffListEntry } from './application/queries/list-staff.query.js';
export { ListRolesQuery, type RoleSummary } from './application/queries/list-roles.query.js';
export {
  InviteStaffCommand,
  type InviteStaffInput,
  type InvitedStaff,
} from './application/commands/invite-staff.command.js';
export {
  AcceptInviteCommand,
  type AcceptInviteInput,
  type OpenInvite,
} from './application/commands/accept-invite.command.js';
export { UpdateStaffCommand, type UpdateStaffInput } from './application/commands/update-staff.command.js';
export { DisableStaffCommand } from './application/commands/disable-staff.command.js';
export { SetRolePermissionsCommand } from './application/commands/set-role-permissions.command.js';
// The grid's own vocabulary, so the contract and the editor describe what the rules enforce
// rather than a second opinion about it (`TP-72`).
export {
  capOf,
  effectiveLevel,
  grantableLevels,
  OWNER_ROLE_CODE,
  READ_ONLY_SECTIONS,
  type RoleGrid,
} from './domain/role-grid.js';
export { INVITE_DAYS } from './domain/invite.js';
export { STAFF_STATUSES, type StaffStatusName } from './domain/lockout.js';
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
