/**
 * The two public routes a forgotten password needs (`TP-425`, `UC-B16`).
 *
 * `SIGN_IN_PATH` lives in `platform/routing/return-to.ts` because the session guard redirects to
 * it; these two are this feature's own, so they live with the feature.
 *
 * **`RESET_PASSWORD_PATH` is also written on the backend.** `RequestPasswordResetCommand` builds
 * the email's button as `${PUBLIC_APP_URL}/reset-password`, and the two workspaces share no code
 * by design — so each side pins the exact string in its own spec, and a change on either side
 * fails there rather than arriving as a dead link in somebody's inbox.
 */

/** Where somebody asks for a code. */
export const FORGOT_PASSWORD_PATH = '/forgot-password';

/** Where they spend it. The address the emailed button opens. */
export const RESET_PASSWORD_PATH = '/reset-password';

/**
 * How many digits a code has.
 *
 * Pinned to the contract's own `^\d{6}$` in `api.spec.ts`, so it cannot drift from the pattern
 * the server validates against. It is here, and not derived from that regular expression at run
 * time, because `maxLength` on an input wants a number and reading one out of a pattern is a
 * clever way of saying six.
 */
export const RESET_CODE_LENGTH = 6;
