/**
 * Minor units to the text a person reads.
 *
 * The API sends an integer and a currency code, never a formatted string: a price is a number
 * until the moment it is shown, and the language it is shown in is the reader's. This is the one
 * place that turns one into the other, so a card, a page and an invoice cannot disagree about
 * where the currency symbol goes.
 *
 * **Whole units, no decimals.** TourPass prices trips in whole dollars — every rounding in the
 * pricing engine lands on one (D43) — so `$1,340` rather than `$1,340.00`. A currency without
 * minor units of its own would need its own divisor; none is enabled (D26).
 */

/** Minor units in one major unit. The same two the backend counts in. */
const MINOR_PER_UNIT = 100;

export type MoneyLocale = 'en' | 'ar';

/**
 * `$1,340`, or `١٬٣٤٠ US$` in Arabic.
 *
 * Arabic uses its own digits, which is what an Arabic-reading visitor expects and what the
 * prototype does. The locale is `ar-EG` rather than plain `ar` so the grouping separator is
 * Egypt's.
 */
export function formatMoney(minor: number, currency: string, locale: MoneyLocale = 'en'): string {
  return new Intl.NumberFormat(locale === 'ar' ? 'ar-EG' : 'en-US', {
    style: 'currency',
    currency,
    maximumFractionDigits: 0,
  }).format(minor / MINOR_PER_UNIT);
}

/** A percentage as a person reads it: `25% off`. Negative is not a discount and is refused. */
export function formatPercent(pct: number, locale: MoneyLocale = 'en'): string {
  return new Intl.NumberFormat(locale === 'ar' ? 'ar-EG' : 'en-US', {
    style: 'percent',
    maximumFractionDigits: 1,
  }).format(Math.max(pct, 0) / 100);
}
