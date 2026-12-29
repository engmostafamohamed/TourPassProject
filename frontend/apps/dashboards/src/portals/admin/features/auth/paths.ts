/**
 * The admin portal's own addresses.
 *
 * `SIGN_IN_PATH` is in `platform/routing/return-to.ts` because the session guard redirects to it
 * and every portal's is the same word; these two belong to this feature.
 *
 * **`STAFF_PATH` is also written on the backend.** `StartStaffSignInCommand` builds the lock
 * alert's button as `${PUBLIC_ADMIN_URL}/staff`, and the two workspaces share no code by design
 * — so each side pins the exact string in its own spec, and a rename fails there rather than
 * arriving as a dead link in the owner's inbox.
 */

/** Where the six digits are typed, after the password. */
export const VERIFY_PATH = '/sign-in/verify';

/** The staff list. `TP-72` builds it; the lock alert already links to it. */
export const STAFF_PATH = '/staff';

/**
 * How many digits a code has.
 *
 * Pinned to the contract's own `^\d{6}$` in `api.spec.ts`, so it cannot drift from the pattern
 * the server validates against — the same arrangement as the client portal's reset code. It is a
 * number here, and not read out of that pattern at run time, because `maxLength` on an input
 * wants a number and parsing one out of a regular expression is a clever way of saying six.
 */
export const TOTP_CODE_LENGTH = 6;
