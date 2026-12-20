/**
 * How many wrong passwords an address may try, and for how long it is then refused (`D19`).
 *
 * The rule is here, apart from the table it counts, because it is arithmetic over a list of
 * times and nothing else — so it can be asked a question without a database, and the question
 * that matters ("does a sixth attempt extend the lock?") is answered by reading twelve lines
 * rather than by running a clock.
 */

/** `D19`: five failed attempts in fifteen minutes, locked fifteen. */
export const SIGN_IN_LIMITS = {
  maxFailures: 5,
  windowMinutes: 15,
} as const;

export interface SignInLimits {
  maxFailures: number;
  windowMinutes: number;
}

export interface LockState {
  locked: boolean;
  /** Seconds until the next attempt is allowed. `0` when it is allowed now. */
  retryAfterSeconds: number;
}

/**
 * Where an address stands, given when its recent failures were.
 *
 * **The window is fixed, not growing** (`D19`): the lock lifts fifteen minutes after the failure
 * that started it, and a refused attempt is never counted — the caller checks this *before* it
 * records anything, so somebody hammering the form does not push their own release further away.
 * A growing lockout would also have to store its own stage, and can hold a real customer out for
 * an hour; while `D15` is open and `TP-425` cannot send a reset email, fifteen minutes is a wait
 * and an hour is a support ticket for a business with no support desk.
 *
 * `failures` may be in any order and may include attempts older than the window; both are
 * filtered here rather than trusted from a query.
 */
export function lockStateFrom(
  failures: readonly Date[],
  now: Date,
  limits: SignInLimits = SIGN_IN_LIMITS,
): LockState {
  const windowMillis = limits.windowMinutes * 60_000;
  const since = now.getTime() - windowMillis;

  const inWindow = failures
    .map((at) => at.getTime())
    .filter((at) => at > since)
    .sort((a, b) => a - b);

  if (inWindow.length < limits.maxFailures) return { locked: false, retryAfterSeconds: 0 };

  // The one that will fall out of the window first is the one that releases them. Counting from
  // the newest instead would hold somebody for a quarter of an hour after their *first* mistake.
  const releasesAt = inWindow[0]! + windowMillis;

  return {
    locked: true,
    // Rounded up, and never below one: `Retry-After: 0` reads as "try again now", which is the
    // one thing a locked caller must not do.
    retryAfterSeconds: Math.max(1, Math.ceil((releasesAt - now.getTime()) / 1000)),
  };
}
