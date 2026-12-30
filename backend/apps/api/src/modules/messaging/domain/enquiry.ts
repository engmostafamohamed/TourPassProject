/**
 * What the contact form accepts, and how often one address may use it (`UC-W08`).
 *
 * The three field rules are **the prototype's own**, read out of `submitForm` in
 * `design/tourpass.html`: a name, an address that looks like one, and at least ten characters of
 * message. The numbers live here so the DTO that refuses a short message and any rule that
 * mentions the same bound read one constant — the arrangement `MIN_PASSWORD_LENGTH` already has,
 * and for the reason this repository has written down eleven times.
 *
 * There is deliberately **no `enquiryProblem()`** beside them. `D51` found that
 * `assertPasswordAllowed`'s `too_short` is unreachable through its own endpoint because the DTO
 * bounds the field with the same constants and zod refuses first; a second validator here would
 * be the same dead code, and worse, it would look like the rule.
 */

/** A name a person typed. Long enough for a full Arabic name, short enough not to be a message. */
export const MAX_NAME_LENGTH = 80;

/** The prototype's `s.msg.trim().length < 10`, which is what `errMsg` tells a visitor. */
export const MIN_MESSAGE_LENGTH = 10;

/**
 * Four thousand characters, which is a long question and not an essay.
 *
 * A bound exists at all because this is an unauthenticated write: without one, a single request
 * decides how much of the database it takes, and the email that carries it has to be rendered.
 */
export const MAX_MESSAGE_LENGTH = 4000;

/** How many enquiries one address may send inside the window below. */
export const ENQUIRIES_PER_WINDOW = 3;

/**
 * The window, in minutes.
 *
 * Fifteen and three, rather than `D19`'s five per fifteen for a sign-in, because the two are
 * different mistakes. Five sign-in attempts are five typos of one password; three enquiries are
 * three separate things somebody chose to say, and a visitor who writes a fourth within a quarter
 * of an hour is almost always a form being used as a megaphone. The numbers are read from here by
 * the endpoint's own description, so the sentence a visitor is shown cannot drift from the rule.
 */
export const ENQUIRY_WINDOW_MINUTES = 15;

/** The start of the window a count is taken over. */
export function enquiryWindowStart(now: Date): Date {
  return new Date(now.getTime() - ENQUIRY_WINDOW_MINUTES * 60_000);
}

/**
 * How long until the oldest enquiry in the window falls out of it, in whole seconds.
 *
 * This is what `Retry-After` carries, and it is computed from the **oldest** row rather than the
 * newest: the window is a sliding one, so the moment a fourth message becomes allowed is the
 * moment the first of the three stops counting. At least one second, because `Retry-After: 0`
 * invites an immediate retry that is refused again.
 */
export function retryAfterSeconds(oldestInWindow: Date, now: Date): number {
  const freesUpAt = oldestInWindow.getTime() + ENQUIRY_WINDOW_MINUTES * 60_000;
  return Math.max(1, Math.ceil((freesUpAt - now.getTime()) / 1000));
}
