/**
 * When a message that failed may be tried again, and when nobody should try any more.
 *
 * This is the part of `TP-103` that carries the requirement. The transport is the easy half: a
 * provider is down for a minute now and then, and a confirmation that vanished because of one
 * bad minute is a customer who paid and heard nothing.
 */

/**
 * Four attempts in all — the first and three retries.
 *
 * Not "keep trying": a message that has failed four times over roughly a quarter of an hour is
 * not failing because of a bad minute, and going on costs the provider's rate limit and buries
 * the real failure under a thousand log lines. It stops at `failed`, which is a row somebody can
 * see and act on.
 */
export const MAX_ATTEMPTS = 4;

/**
 * How long to wait before each retry, in seconds: 1 minute, 5, then 15.
 *
 * A fixed table rather than computed backoff, because the numbers are the decision and a reader
 * should be able to see them. The first wait is short because most failures are a blip; the last
 * is long enough that a provider having a bad few minutes recovers inside it.
 */
export const RETRY_DELAYS_SECONDS = [60, 5 * 60, 15 * 60] as const;

/** What to do with a message whose send has just failed. */
export type AfterFailure = { giveUp: true } | { giveUp: false; nextTryAt: Date };

/**
 * Reads the attempt count *after* the failed attempt was counted.
 *
 * So `attempts` of 1 means one attempt has happened and the first delay applies. The caller
 * increments before asking, because the increment and the decision have to be the same write:
 * deciding first and incrementing afterwards leaves a crash between them retrying for ever.
 */
export function afterFailure(attempts: number, now: Date): AfterFailure {
  if (attempts >= MAX_ATTEMPTS) return { giveUp: true };

  // `attempts` is 1 after the first failure, and the first delay is at index 0. The last delay
  // stands in for anything beyond the table, which `MAX_ATTEMPTS` already prevents.
  const last = RETRY_DELAYS_SECONDS[RETRY_DELAYS_SECONDS.length - 1] ?? 0;
  const seconds = RETRY_DELAYS_SECONDS[attempts - 1] ?? last;

  return { giveUp: false, nextTryAt: new Date(now.getTime() + seconds * 1000) };
}
