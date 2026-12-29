import { StaffStatus } from '../../../generated/prisma/enums.js';

/**
 * What a run of wrong passwords does to a staff account — `UC-S01` criterion 2 (`TP-54`).
 *
 * This is the staff twin of `sign_in_attempts`, which `modules/customers` owns for `D19`, and it
 * is deliberately **not** the same mechanism. A customer's failures are counted per email address
 * in a table of their own, because a public sign-in form collects addresses belonging to people
 * with no account and a column on `customers` would exist only for addresses that do. Staff are
 * different in both respects: the account certainly exists, and `Staff.failedSignIns` has been in
 * the schema since `TP-88` waiting for this. One column, no table.
 *
 * It is also a **lock, not a cool-off.** `D19` gives a customer fifteen minutes and then lets them
 * try again; five wrong passwords on a staff account leaves `StaffStatus.locked` until somebody
 * clears it (`TP-72`), because the admin is where the money and everybody's passport numbers are,
 * and an attacker who can wait fifteen minutes has all night.
 */

/** Every status the column can hold, in one list this module can read. */
export const STAFF_STATUSES = ['invited', 'active', 'locked', 'disabled'] as const;

export type StaffStatusName = (typeof STAFF_STATUSES)[number];

/**
 * Five, the figure `D19` settled for a customer and the same one here.
 *
 * It is low on purpose. A staff password is typed by somebody who knows it, from a device they
 * own, and five is already more mistakes than a person makes; the cost of the fifth being wrong is
 * a message to the owner, not a lost sale.
 */
export const MAX_FAILED_SIGN_INS = 5;

/**
 * Whether this account may sign in at all, whatever the password says.
 *
 * `active` and nothing else, which is what makes `invited` cost nothing to enforce: somebody who
 * has been sent a link but has not set a password and a second factor cannot get in, and the
 * refusal is the same one a locked or a departed colleague gets (`TP-72` criterion 2).
 */
export const canSignIn = (status: StaffStatusName): boolean => status === 'active';

/** What to write down after one wrong password, and whether this was the one that locked it. */
export interface AfterFailure {
  failedSignIns: number;
  status: StaffStatusName;
  /** True only on the attempt that crosses the line, so the owner is alerted once and not forever. */
  justLocked: boolean;
}

/**
 * The counting rule.
 *
 * `justLocked` is what criterion 2's alert hangs on, and it is a property of **this attempt**
 * rather than of the account: an already-locked account that is tried again must not email the
 * owner a second time, or a determined attacker turns the alert into a way of flooding the one
 * mailbox that is supposed to notice them.
 */
export function afterFailedSignIn(failedSoFar: number, status: StaffStatusName): AfterFailure {
  const failedSignIns = Math.max(failedSoFar, 0) + 1;

  // A disabled account stays disabled, and an invited one stays invited. Locking either would
  // say something untrue about why it cannot be used, and an unlock would then quietly let in
  // somebody who was let go, or somebody who never accepted (`TP-72`).
  if (status === 'disabled' || status === 'invited') return { failedSignIns, status, justLocked: false };

  const locked = failedSignIns >= MAX_FAILED_SIGN_INS;

  return {
    failedSignIns,
    status: locked ? 'locked' : status,
    justLocked: locked && status !== 'locked',
  };
}

/**
 * What a right password does to the account, so the two commands that can finish a sign-in write
 * the same thing.
 *
 * Four mistakes followed by the right password leave nothing behind — the same rule `D19` states
 * for a customer, and the reason the count is reset rather than aged out: a colleague who
 * mistypes their password on Monday and again on Friday has not made five attempts at anything.
 */
export const afterSuccessfulSignIn = (now = new Date()): { failedSignIns: 0; lastLoginAt: Date } => ({
  failedSignIns: 0,
  lastLoginAt: now,
});

/**
 * How many tries are left, for the one place it is honest to say so: a log line. **Never answered
 * to the browser** — a count is a free measure of how close an attacker is, and it tells them the
 * address belongs to a real account.
 */
export const triesLeft = (failedSoFar: number): number =>
  Math.max(MAX_FAILED_SIGN_INS - Math.max(failedSoFar, 0), 0);

/**
 * A guard against the list above drifting from the database's own.
 *
 * Exported rather than asserted inline so `lockout.spec.ts` reads it: a domain file that copies a
 * Prisma enum is the `TP-33` fault waiting to happen, and `booking.spec.ts` and
 * `pricing-rules.spec.ts` already carry the same check.
 */
export const PRISMA_STAFF_STATUSES = Object.values(StaffStatus);
