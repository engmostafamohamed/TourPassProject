/**
 * The challenge the password step handed over, read back out of the router's state.
 *
 * It travels in `navigate(..., { state })` and **not** in the address: a token in a URL is a
 * token in the browser's history, in a bookmark, in a referrer header and in whatever anybody
 * pastes when they ask for help. The state is in memory and goes no further.
 *
 * Anything else — a reload, somebody typing `/sign-in/verify` by hand, a bookmark of this screen
 * — produces `null`, which the page answers by sending them back to the password. That is not an
 * error: the challenge lasts five minutes and the password step is the only thing that mints one.
 *
 * Its own file, like the client portal's `handed-email.ts`, because a page module that also
 * exports a helper breaks fast refresh — and because what to believe from the router's state is
 * worth testing without rendering anything.
 */

export interface HandedChallenge {
  challengeToken: string;
  /** The search string the sign-in page was opened with, so `?next=` survives both steps. */
  next: string;
}

/** The challenge, or `null` when this screen was reached some other way. */
export function handedChallenge(state: unknown): HandedChallenge | null {
  if (state === null || typeof state !== 'object') return null;

  const { challengeToken, next } = state as { challengeToken?: unknown; next?: unknown };
  if (typeof challengeToken !== 'string' || challengeToken === '') return null;

  return { challengeToken, next: typeof next === 'string' ? next : '' };
}
