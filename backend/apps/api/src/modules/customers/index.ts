/** Everything outside this module may use, and nothing else. */
export { CustomersModule } from './customers.module.js';
export {
  CreateAccountCommand,
  type CreatedCustomer,
  type NewAccount,
} from './application/commands/create-account.command.js';
export {
  type Credentials,
  type SignedInCustomer,
  SignInCommand,
} from './application/commands/sign-in.command.js';
export { type CustomerProfile, MeQuery } from './application/queries/me.query.js';
export { RequestPasswordResetCommand } from './application/commands/request-password-reset.command.js';
export {
  ResetPasswordCommand,
  type ResetPasswordInput,
} from './application/commands/reset-password.command.js';
// `UC-B16`'s numbers, so the endpoint's description, the form's hint and the rule that enforces
// them cannot drift — the same reason `SIGN_IN_LIMITS` is exported below.
export {
  RESET_CODES_PER_WINDOW,
  RESET_CODE_LENGTH,
  RESET_CODE_MAX_ATTEMPTS,
  RESET_CODE_MINUTES,
} from './domain/reset-code.js';
// The password rule, so the DTO that refuses a short password and the command that refuses it
// read the same number. Two copies of `8` is one copy too many.
//
// `assertPasswordAllowed` is exported for the same reason, and the second caller is not a
// customer: a staff member setting theirs from an invite (`TP-72`) answers to the same rule, and
// no decision says otherwise. One rule, two kinds of account — the alternative is a second copy
// of `D38`'s eight characters in `modules/iam`, which is how two copies become one bug.
export { assertPasswordAllowed, MAX_PASSWORD_LENGTH, MIN_PASSWORD_LENGTH } from './domain/password.js';
export {
  FindCustomerByContactQuery,
  type MatchedCustomer,
  type MatchedOn,
} from './application/queries/find-by-contact.query.js';
export { egyptianLocalForm, normalizePhone, phoneProblem, type PhoneProblem } from './domain/phone.js';
// The one spelling of an address, exported for the same reason `normalizePhone` is: anything
// that stores an email beside a unique index has to agree with this module about what
// `Nour@x.com` and `nour@x.com` are. `waitlist_entries` is the second such index (TP-47).
export { normalizeEmail } from './domain/email.js';
// `D19`'s numbers, so the endpoint's description and the rule that enforces them cannot drift.
export { SIGN_IN_LIMITS, lockStateFrom, type LockState } from './domain/sign-in-window.js';
