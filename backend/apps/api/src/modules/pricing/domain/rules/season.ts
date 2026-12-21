import type { PricingRule, PricingRuleRow } from './rule.js';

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
 * Reads a programme's seasons, **ordered by start date**, whatever order the rows arrive in.
 *
 * The order is this rule's own business, because `seasonFor` below takes the first match rather
 * than the best one — so "first" has to mean "earliest", every time, or two overlapping seasons
 * would price differently depending on how the database happened to return them.
 *
 * Two kinds of row are dropped rather than kept as no-ops:
 *
 *   * **a season of 0%** — the quote reports which rules fired, and a 0% season in that list is a
 *     question a traveller should not have to ask;
 *   * **a season with no start date**, which there is nothing to run from.
 */
export const seasonRule: PricingRule<Season[]> = {
  kind: 'season',

  read(rows: readonly PricingRuleRow[]): Season[] {
    return rows
      .filter((row) => row.fromDate !== null && (row.pct ?? 0) !== 0)
      .map((row) => ({
        from: row.fromDate as string,
        // A season with no end is one day long, which is how a single blackout date is written.
        to: row.toDate ?? (row.fromDate as string),
        pct: row.pct as number,
      }))
      .sort((a, b) => (a.from < b.from ? -1 : 1));
  },
};

/**
 * The season covering a departure date, or null.
 *
 * **The first match wins, not the best one.** Two overlapping seasons are a mistake in the
 * programme's setup, and picking the cheaper or the dearer of them would hide it; the prototype
 * takes the first and so does this. They arrive in date order from `seasonRule`.
 *
 * No date means no season: a visitor who has not chosen a departure yet is quoted the plain
 * list price, never a seasonal one they might not get.
 */
export function seasonFor(seasons: readonly Season[], date: string | null): Season | null {
  if (!date) return null;
  return seasons.find((season) => date >= season.from && date <= season.to) ?? null;
}
