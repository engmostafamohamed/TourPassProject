import type { PricingRuleRow } from './rules/rule.js';

/**
 * A `pricing_rules` row as Prisma hands it over, turned into what the domain counts in.
 *
 * Two translations, and both have bitten this project before. `pct` is a `Decimal(6,3)`, which
 * the driver adapter delivers as a string — `Number()` is what makes 7.5 a number and not the
 * text `"7.500"`. `from_date` and `to_date` are `date` columns, which arrive as a `Date` at
 * midnight UTC, and a season runs over **calendar days** (`D12`), so the day is what is kept.
 *
 * It is a module of its own because there are three readers: the public quote, the admin's read
 * of the tab, and the preview of rules that have not been saved. It was private to
 * `get-quote.query.ts` until `TP-58`, and a second copy would have been the twelfth time this
 * repository wrote one rule twice.
 */
export function asRuleRows(
  rows: readonly {
    kind: string;
    pct: unknown;
    fromDate: Date | null;
    toDate: Date | null;
    minPax: number | null;
    childAgeFrom: number | null;
    childAgeTo: number | null;
    amountMinor: number | null;
    vehicleCapacity: number | null;
  }[],
): PricingRuleRow[] {
  return rows.map((row) => ({
    kind: row.kind as PricingRuleRow['kind'],
    fromDate: row.fromDate ? row.fromDate.toISOString().slice(0, 10) : null,
    toDate: row.toDate ? row.toDate.toISOString().slice(0, 10) : null,
    minPax: row.minPax,
    childAgeFrom: row.childAgeFrom,
    childAgeTo: row.childAgeTo,
    pct: row.pct === null || row.pct === undefined ? null : Number(row.pct),
    amountMinor: row.amountMinor,
    vehicleCapacity: row.vehicleCapacity,
  }));
}
