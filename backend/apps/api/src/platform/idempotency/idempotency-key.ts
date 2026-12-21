import { DomainError } from '@tourpass/shared';

/**
 * What counts as an `Idempotency-Key`.
 *
 * A rule of its own file because two things have to agree on it: the interceptor that enforces
 * it and the contract that documents it. One copy of the numbers, so a header a client is told
 * to send is the header the server accepts.
 */

/** Long enough to be unguessable, short enough to fit in a header a browser will send. */
export const IDEMPOTENCY_KEY_MIN = 8;
export const IDEMPOTENCY_KEY_MAX = 200;

/** The sentence a client is given when the header is missing or the wrong size. */
export const idempotencyKeyRule = `Send an Idempotency-Key header of ${String(IDEMPOTENCY_KEY_MIN)} to ${String(IDEMPOTENCY_KEY_MAX)} characters.`;

/**
 * The key, or a refusal.
 *
 * **Required, not optional-with-a-fallback.** A key the server invented cannot match the retry
 * of a request the server never saw — the one case idempotency exists for. Refusing is honest:
 * the caller has to decide what identifies its attempt.
 */
export function idempotencyKeyFrom(header: string | undefined): string {
  const key = (header ?? '').trim();

  if (key.length < IDEMPOTENCY_KEY_MIN || key.length > IDEMPOTENCY_KEY_MAX) {
    throw new DomainError('VALIDATION_FAILED', idempotencyKeyRule, { header: 'Idempotency-Key' });
  }

  return key;
}
