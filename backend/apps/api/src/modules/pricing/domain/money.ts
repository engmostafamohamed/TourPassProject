/**
 * How a price is rounded, which is the first thing to get right and the easiest to get wrong.
 *
 * Money is stored in minor units (D29), but the prototype prices trips in **whole dollars**:
 * every step of `pxQuote` ends in `Math.round` over a dollar amount, so $1591.25 is charged as
 * $1591. Rounding the same arithmetic at the cent instead would answer $1591.25 — right by
 * arithmetic, wrong by a quarter against `test/golden/prototype-quotes.json`, which is the
 * reference D17 makes the engine match.
 *
 * So the arithmetic stays in minor units throughout — one unit, no conversions to forget — and
 * rounds to a whole major unit wherever the prototype rounds. Add-ons are different and are not
 * rounded here: the prototype multiplies those to the cent (`r2`), and in minor units an integer
 * multiplication is already exact.
 */

/** Minor units in one major unit. Two for every currency TourPass will take. */
const MINOR_PER_UNIT = 100;

/**
 * Rounds a minor-unit amount to a whole major unit: 159_125 becomes 159_100.
 *
 * Half rounds up, as `Math.round` does, which is what the prototype did and therefore what the
 * golden file records. It is not banker's rounding and must not become it.
 */
export function wholeUnits(minor: number): number {
  return Math.round(minor / MINOR_PER_UNIT) * MINOR_PER_UNIT;
}

/** A percentage of an amount, rounded to a whole major unit. */
export function pctOf(minor: number, pct: number): number {
  return wholeUnits((minor * pct) / 100);
}
