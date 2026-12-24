import { randomInt } from 'node:crypto';

/**
 * The code that lets somebody who has forgotten their password set a new one (`UC-B16`).
 *
 * **Six digits, and that number is the whole design.** It is short enough to read off a phone and
 * type with one hand, which is the point of sending a code rather than a link — but a million
 * possibilities is not many, so every other rule here exists to make six digits safe:
 *
 * | Rule | Without it |
 * |---|---|
 * | Fifteen minutes | A code read out of an old email months later still works |
 * | Single use | A code in a mailbox somebody else later reads is a permanent key |
 * | Five wrong answers and it dies | An attacker who knows the address guesses until the fifteen minutes run out |
 * | Only the newest code works | Every request leaves another live key behind |
 * | Hashed with argon2, never SHA-256 | A leak of `login_tokens` is a million-row rainbow table that takes seconds |
 *
 * The last one is why the row is found by its customer and the code verified against it, instead
 * of the table being looked up by the hash of what was typed. A salted hash cannot be looked up,
 * and that is the price of it being worth having.
 */

/** Six digits (`UC-B16`). */
export const RESET_CODE_LENGTH = 6;

/** Fifteen minutes (`UC-B16`), the same window `D19` locks a hammered address for. */
export const RESET_CODE_MINUTES = 15;

/**
 * How many wrong codes one token survives.
 *
 * Five, matching `D19`'s allowance for wrong passwords — a person who mistypes a six-digit code
 * twice is not an attacker, and one who has typed it wrong five times is reading the wrong email.
 */
export const RESET_CODE_MAX_ATTEMPTS = 5;

/**
 * How many codes one address may be sent inside the window.
 *
 * This is not about guessing; it is about **not being used to post mail to somebody**. A form
 * that takes an address and sends it an email is a way to fill a stranger's inbox, and the
 * refusal must not be visible, or it would answer the question the equal reply exists to refuse.
 * So the cap is enforced in silence: the reply is the same, and nothing is sent.
 *
 * Three rather than one, because a customer who deletes the email by accident should not have to
 * wait a quarter of an hour, and the first code stops working the moment the second is made.
 */
export const RESET_CODES_PER_WINDOW = 3;

/** Where a token stands. Only `live` may be spent. */
export type ResetCodeState = 'live' | 'expired' | 'used' | 'burnt';

/** As much of a `login_tokens` row as the decision needs. */
export interface ResetToken {
  expiresAt: Date;
  usedAt: Date | null;
  attempts: number;
}

/**
 * A fresh code, as the customer will read it.
 *
 * `randomInt` and not `Math.random`: the second is a predictable sequence, so an attacker who has
 * seen one code could compute the next. It is a string because leading zeros are part of it —
 * `004271` is a perfectly good code and `4271` is not the same thing.
 */
export function newResetCode(): string {
  const ceiling = 10 ** RESET_CODE_LENGTH;

  return String(randomInt(0, ceiling)).padStart(RESET_CODE_LENGTH, '0');
}

/** When a code made now stops working. */
export function resetCodeExpiry(now: Date): Date {
  return new Date(now.getTime() + RESET_CODE_MINUTES * 60_000);
}

/**
 * Whether this token may still be spent, and if not, why.
 *
 * The order is the order a customer needs to hear: **used** before **expired**, because somebody
 * who has already reset their password should be told that rather than that their code is old,
 * and **burnt** last, because it is the rarest and the only one that is nobody's mistake.
 */
export function resetCodeState(token: ResetToken, now: Date): ResetCodeState {
  if (token.usedAt !== null) return 'used';
  if (token.expiresAt <= now) return 'expired';
  if (token.attempts >= RESET_CODE_MAX_ATTEMPTS) return 'burnt';

  return 'live';
}

/** The start of the window `RESET_CODES_PER_WINDOW` is counted over. */
export function resetWindowStart(now: Date): Date {
  return new Date(now.getTime() - RESET_CODE_MINUTES * 60_000);
}

/**
 * How long after it was made a code is still **recognised** — which is not how long it works.
 *
 * Deliberately longer than `RESET_CODE_MINUTES`, and that is the whole of it. A code is looked up
 * by when it was made, and it stops working fifteen minutes after that — so a window of fifteen
 * minutes means a code leaves the search at the same instant it expires, and the one answer
 * criterion 4 asks for, *"that code has expired, ask for a new one"*, can never be given: nothing
 * matches, so the caller gets the bare refusal and no idea what to do about it.
 *
 * Found by running it (`TP-425`), an hour after asking for the code. Both tests of the expiry had
 * back-dated `expiresAt` and left `createdAt` at now — a state the real path never produces, and
 * the test double that lies this file has been caught by three times before.
 *
 * An hour: long enough that somebody who comes back to a tab and types their code is told what
 * happened, short enough that a code found in an old mailbox is simply not recognised.
 */
export const RESET_CODE_LOOKUP_MINUTES = RESET_CODE_MINUTES * 4;

/**
 * The oldest code still worth comparing against.
 *
 * Only the newest `RESET_CODES_PER_WINDOW` inside it are read, so the work stays bounded at three
 * argon2 verifications however many codes an hour holds.
 */
export function resetLookupStart(now: Date): Date {
  return new Date(now.getTime() - RESET_CODE_LOOKUP_MINUTES * 60_000);
}
