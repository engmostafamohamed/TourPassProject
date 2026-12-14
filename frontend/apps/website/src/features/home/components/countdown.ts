/**
 * The arithmetic behind the deal bar's clock, out of the component so it can be tested.
 *
 * The component's job is to tick and to draw; working out what to draw is this. The website's
 * vitest suite runs `.spec.ts` and not rendering — there is no Playwright suite yet, although
 * `vitest.config.mts` already describes one — so logic that stays inside a `.tsx` is logic
 * nothing checks.
 */

/** How the clock is read: days, hours, minutes, seconds, each already padded. */
export interface Remaining {
  days: string;
  hours: string;
  minutes: string;
  seconds: string;
}

/**
 * Whole seconds between now and then, or null once there are none.
 *
 * Null rather than 0, because "no time left" and "under a second left" are the same thing to
 * a visitor and the bar should stop showing a clock for both.
 */
export function secondsUntil(endsAt: string, now: number = Date.now()): number | null {
  const left = Math.floor((new Date(endsAt).getTime() - now) / 1000);
  return left > 0 ? left : null;
}

function pad(value: number): string {
  return String(value).padStart(2, '0');
}

/** Seconds split into the four fields the bar prints, each two digits wide. */
export function remainingOf(seconds: number): Remaining {
  return {
    days: pad(Math.floor(seconds / 86400)),
    hours: pad(Math.floor((seconds % 86400) / 3600)),
    minutes: pad(Math.floor((seconds % 3600) / 60)),
    seconds: pad(seconds % 60),
  };
}
