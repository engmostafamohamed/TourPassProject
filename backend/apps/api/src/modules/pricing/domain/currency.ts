import { wholeUnits } from './money.js';

/**
 * Which currencies TourPass charges in, and how an amount crosses between them.
 *
 * **USD alone is enabled at launch** (D26) — customer prices and agent payouts alike. The path is
 * built anyway because EGP for Egyptian customers is the intended next step, and CLAUDE.md asks
 * that adding one be a settings change rather than a rewrite. The artifact's `geoPay` feature
 * would add EUR and EGP with a margin, and is not decided.
 *
 * The rate itself is not here. Where a day's rate comes from and how long it is held is D10,
 * still open; a quote is handed the rate it was priced at so that the number a traveller agreed
 * to is the number they are charged, whatever the market did overnight.
 */

/** ISO 4217, upper case. */
export const ENABLED_CURRENCIES = ['USD'] as const;

export type EnabledCurrency = (typeof ENABLED_CURRENCIES)[number];

export function isEnabled(code: string): code is EnabledCurrency {
  return (ENABLED_CURRENCIES as readonly string[]).includes(code);
}

/**
 * An amount in another currency, at a given rate, rounded the way a price is rounded.
 *
 * A rate of 1 is the same currency and returns the amount untouched, which is the only path
 * taken today — so the rounding below is not exercised in production yet and is tested instead.
 */
export function convert(minor: number, rate: number): number {
  return rate === 1 ? minor : wholeUnits(minor * rate);
}
