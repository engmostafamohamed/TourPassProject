import { createHash, randomBytes } from 'node:crypto';

/**
 * The thing between the password and the code — `UC-S01` criterion 1 (`TP-54`).
 *
 * *"Given a correct email and password, then a 6-digit authenticator code is required **before
 * access**."* So the password step cannot answer with a session, and it cannot answer with nothing
 * either: the second request has to prove that the first one happened. That proof is this
 * challenge — a random token, stored hashed, spent once.
 *
 * ## Why it is a row and not a signed token
 *
 * A self-describing token needs a signing key (a new secret, in a product whose rule is that
 * secrets live only in environment variables), and it cannot be revoked or counted. Counting is
 * the part that matters: six digits are a million possibilities and the window forgives a step
 * either way, so without a ceiling on attempts an attacker who has the password can simply keep
 * guessing. `login_tokens.attempts` exists for exactly this reason on the customer side
 * (`TP-425`), and this is the same rule for a different table.
 *
 * ## Why the token is hashed with SHA-256 and the reset code is not
 *
 * `TP-425` uses argon2 for a six-digit code, because a fast hash of a million possibilities is
 * reversible on a laptop. This token is 32 random bytes, so there is nothing to search: SHA-256 is
 * what a session token uses (`session-cookie.ts`) and is right for the same reason.
 */

/**
 * Five minutes, which is how long somebody takes to open an authenticator app and read six digits
 * — plus room to fumble it. Long enough that nobody is sent back to the password step for being
 * slow, short enough that a token left in a browser's history is worth nothing by the time anybody
 * finds it.
 */
export const CHALLENGE_MINUTES = 5;

/**
 * Five wrong codes and the challenge is spent. The password step has to be done again, which
 * costs an attacker the one thing they are short of — and costs a real person ten seconds.
 */
export const CHALLENGE_MAX_ATTEMPTS = 5;

/** A new challenge token. Answered to the browser once and never stored in this form. */
export const newChallengeToken = (): string => randomBytes(32).toString('base64url');

/** What goes in the database. Never the token itself. */
export const hashChallengeToken = (token: string): string => createHash('sha256').update(token).digest('hex');

/** When a challenge created now stops working. */
export const challengeExpiry = (now = new Date()): Date =>
  new Date(now.getTime() + CHALLENGE_MINUTES * 60 * 1000);

/** The columns `challengeProblem` reads. A row, as the database holds it. */
export interface ChallengeRow {
  expiresAt: Date;
  usedAt: Date | null;
  attempts: number;
}

/** Why this challenge cannot be used. `null` when it can. */
export type ChallengeProblem = 'expired' | 'used' | 'too_many_attempts';

/**
 * Whether a challenge is still good for one more code.
 *
 * The order is the order a person would want to be told in: a challenge that has expired is a
 * challenge to start again, whether or not it was also used. **The caller answers the same refusal
 * for all three** — this distinction is for the log, not for the screen, because which of them it
 * is tells somebody holding a stolen token how far they got.
 */
export function challengeProblem(row: ChallengeRow, now = new Date()): ChallengeProblem | null {
  if (row.expiresAt <= now) return 'expired';
  if (row.usedAt !== null) return 'used';
  if (row.attempts >= CHALLENGE_MAX_ATTEMPTS) return 'too_many_attempts';

  return null;
}
