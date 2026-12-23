import { DomainError, fieldProblem } from '@tourpass/shared';

/**
 * What counts as an acceptable password.
 *
 * Eight characters or more, which is the founder's call in `D38` and what the prototype already
 * checked (`tourpass.html:3047`, `s.bpass.length < 8`). Nothing else: no required digit, no
 * required symbol, no forced rotation. Those rules push people towards `Password1!` and towards
 * writing it down, and NIST stopped recommending them in 2017.
 *
 * It is a rule, not a shape, so it lives here rather than in a DTO: the booking flow (`TP-424`),
 * the reset flow (`TP-425`) and an admin creating an account by hand must all get the same
 * answer, and only one of those three arrives over HTTP.
 */

/** `D38`: eight characters or more. */
export const MIN_PASSWORD_LENGTH = 8;

/**
 * A bound, not a rule.
 *
 * Argon2's cost comes from its memory parameter and not from how long the input is, so a very
 * long password is not expensive to hash — but a megabyte arriving in a field called `password`
 * is not a password, and the place to say so is before it reaches the hasher.
 */
export const MAX_PASSWORD_LENGTH = 200;

/**
 * Throws unless this password may be used. Returns nothing: there is no "mostly acceptable".
 *
 * `VALIDATION_FAILED` with the field named, so the client can put the message under the right
 * input — the same shape `ZodValidationPipe` raises, because to the client it is the same thing
 * (`D51`: there is one shape, and this is it).
 */
export function assertPasswordAllowed(password: string): void {
  if (password.length < MIN_PASSWORD_LENGTH) {
    throw new DomainError(
      'VALIDATION_FAILED',
      'The password is too short.',
      fieldProblem('password', 'too_short', `At least ${MIN_PASSWORD_LENGTH} characters.`),
    );
  }

  if (password.length > MAX_PASSWORD_LENGTH) {
    throw new DomainError(
      'VALIDATION_FAILED',
      'The password is too long.',
      fieldProblem('password', 'too_long', `At most ${MAX_PASSWORD_LENGTH} characters.`),
    );
  }
}
