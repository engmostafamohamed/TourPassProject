/**
 * A season moves the list price for the dates it covers: up in high season, down in low.
 *
 * It is the first rule applied, and it applies to the list price rather than to the total, so a
 * group discount later takes its percentage off the raised price and not the other way round.
 */

export interface Season {
  /** A calendar day, `2026-12-20`. Trip dates are dates, not instants (D12). */
  from: string;
  /** The last day the season covers, inclusive. */
  to: string;
  /** Positive raises the price, negative lowers it. */
  pct: number;
}

/**
 * The season covering a departure date, or null.
 *
 * **The first match wins, not the best one.** Two overlapping seasons are a mistake in the
 * programme's setup, and picking the cheaper or the dearer of them would hide it; the prototype
 * takes the first and so does this. Ordering them is `pricingRulesOf`'s job.
 *
 * No date means no season: a visitor who has not chosen a departure yet is quoted the plain
 * list price, never a seasonal one they might not get.
 */
export function seasonFor(seasons: readonly Season[], date: string | null): Season | null {
  if (!date) return null;
  return seasons.find((season) => date >= season.from && date <= season.to) ?? null;
}
