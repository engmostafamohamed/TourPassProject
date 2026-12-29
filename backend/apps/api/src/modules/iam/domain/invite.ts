import { createHash, randomBytes } from 'node:crypto';

/**
 * How somebody joins the team (`UC-S20` criterion 2, `TP-72`).
 *
 * The same shape as the sign-in challenge beside it and the customer's reset code (`D54`): a
 * random secret that is **stored as a hash and sent once**. The differences are deliberate.
 *
 *   - **32 bytes, not six digits.** A reset code is typed by a person, so it has to be short and
 *     is kept safe by counting attempts; an invite is clicked, so it can be long and needs no
 *     counter at all — there is nothing to guess in 256 bits.
 *   - **SHA-256, not argon2.** Argon2 exists to make a short, low-entropy secret expensive to
 *     search. There is no search here, and a slow hash on every click would buy nothing.
 *   - **Seven days, not fifteen minutes.** The person is not sitting at the screen waiting for
 *     it; they are at lunch, or it is Friday. A week is long enough to be usable and short
 *     enough that a forwarded mailbox is not a permanent way in.
 */

/** How long an invite can be accepted for. */
export const INVITE_DAYS = 7;

const INVITE_TOKEN_BYTES = 32;

/** A fresh invite secret. Sent in the email's link and stored nowhere in this form. */
export const newInviteToken = (): string => randomBytes(INVITE_TOKEN_BYTES).toString('base64url');

/** What goes in the column. */
export const hashInviteToken = (token: string): string => createHash('sha256').update(token).digest('hex');

export const inviteExpiry = (now = new Date()): Date =>
  new Date(now.getTime() + INVITE_DAYS * 24 * 60 * 60 * 1000);

/** What is wrong with an invite somebody is trying to spend. */
export type InviteProblem = 'expired' | 'already_used';

/**
 * Is there anything left to accept?
 *
 * Used before the account is touched, and the caller turns **every** answer — including "no such
 * token" — into one refusal. Unlike `D54`'s reset code, where somebody who typed the right six
 * digits has proved they can read the mailbox and is owed the reason, an invite link is a single
 * string: whoever holds a finished one learns only that it is finished, and whoever holds a
 * wrong one must not learn that invites exist at this address.
 */
export function inviteProblem(
  invite: { expiresAt: Date; acceptedAt: Date | null },
  now = new Date(),
): InviteProblem | null {
  if (invite.acceptedAt !== null) return 'already_used';
  if (invite.expiresAt.getTime() <= now.getTime()) return 'expired';
  return null;
}
