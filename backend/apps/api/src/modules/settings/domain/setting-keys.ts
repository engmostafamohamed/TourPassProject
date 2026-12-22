/**
 * The `settings` rows this module owns, named once.
 *
 * A key is a string in a `where` clause and a string in the seed, and the two have to be the same
 * string or the seed writes a row nothing reads — which fails silently, because a missing row is
 * indistinguishable from a row nobody has set yet.
 *
 * The naming is `<area>.<thing>`, as `settings.prisma`'s own comment gives it (`deposit.pct`).
 */

/** The whole list of currencies a visitor may be shown prices in. One row, so one edit adds one. */
export const CURRENCIES_KEY = 'money.currencies';

/** Which of them a visitor who has never chosen starts in. */
export const DEFAULT_CURRENCY_KEY = 'money.defaultCurrency';
