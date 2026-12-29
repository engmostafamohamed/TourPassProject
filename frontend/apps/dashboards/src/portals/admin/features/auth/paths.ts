/**
 * The admin portal's own addresses.
 *
 * `SIGN_IN_PATH` is in `platform/routing/return-to.ts` because the session guard redirects to it
 * and every portal's is the same word; these two belong to this feature.
 *
 * **The lock alert's address moved to `features/team/paths.ts`** when `TP-72` built the page
 * behind it — and became `/team` rather than `/staff`, because `menuFor` builds every menu entry
 * from the section's own name and this page belongs to `team`. It is the address the alert links
 * to and it belongs to the feature that owns the screen, not to the one that sends the email.
 */

/** Where the six digits are typed, after the password. */
export const VERIFY_PATH = '/sign-in/verify';

/**
 * How many digits a code has.
 *
 * Pinned to the contract's own `^\d{6}$` in `api.spec.ts`, so it cannot drift from the pattern
 * the server validates against — the same arrangement as the client portal's reset code. It is a
 * number here, and not read out of that pattern at run time, because `maxLength` on an input
 * wants a number and parsing one out of a regular expression is a clever way of saying six.
 */
export const TOTP_CODE_LENGTH = 6;
