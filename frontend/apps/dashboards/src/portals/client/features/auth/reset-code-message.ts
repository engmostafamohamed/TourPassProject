import { ApiError, translationKeyFor } from '@tourpass/api-client';
import type { FieldProblem } from '@tourpass/api-client/client/models';

/**
 * Which sentence a refused reset code earns (`TP-425`).
 *
 * The server answers one code for every refusal — `RESET_CODE_INVALID`, for an unknown address,
 * an address that never asked and a wrong code alike — so that the form cannot be used to find
 * out which addresses have an account. But a code that is **right** and too late carries a reason
 * as well, because by then the caller has proved they can read the email, and the three reasons
 * ask for different things: a wrong code means check the digits, and the other three mean ask for
 * a new one. Printing one sentence for all four would send somebody back to retype a code that
 * will never work again.
 *
 * The reason arrives in `D51`'s one shape, `details.fields[0]`, matched on its path so a reason
 * about some other field cannot be read as this one.
 */

/** The three reasons the server names, each with the words for it. */
const BY_REASON: Record<string, string> = {
  expired: 'errors.resetCodeExpired',
  already_used: 'errors.resetCodeAlreadyUsed',
  too_many_attempts: 'errors.resetCodeTooManyAttempts',
};

/** What the server said was wrong with the code, if it said anything. */
function reasonFor(error: unknown): string | undefined {
  if (!(error instanceof ApiError)) return undefined;

  const fields = error.details.fields;
  if (!Array.isArray(fields)) return undefined;

  return (fields as FieldProblem[]).find((field) => field.path === 'code')?.reason;
}

/**
 * The translation key for a failed reset.
 *
 * Falls back to the key for the error's own code — and from there to `errors.UNKNOWN` — so a
 * reason nobody has written words for yet still reads as a sentence rather than as a key path.
 */
export function resetCodeMessageKey(error: unknown): string {
  const reason = reasonFor(error);

  return (reason === undefined ? undefined : BY_REASON[reason]) ?? translationKeyFor(error);
}

/** Every key this map can produce, for the spec that checks both catalogues answer them. */
export const RESET_CODE_MESSAGE_KEYS = Object.values(BY_REASON);
