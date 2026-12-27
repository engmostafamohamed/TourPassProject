import { CAIRO_TIME_ZONE } from '../time/cairo-time.js';
import { DEFAULT_LANGUAGE, type Language } from './language.js';

/**
 * The money and dates an **email** carries, in the reader's language.
 *
 * Normally the API sends an integer and a currency and the screen formats it — a price is a
 * number until the moment it is shown. An email has no screen: the server writes the final text,
 * so the server has to do the formatting that `frontend/packages/shared/src/format/` does for
 * every page.
 *
 * **It must agree with that file, and it cannot import it.** The two workspaces share no code at
 * all, by design: the only thing that crosses is the OpenAPI contract. So the options below are
 * copied deliberately, and `format.spec.ts` pins the exact strings — if the two ever drift, each
 * side's spec says what it produces and the difference is visible rather than discovered by a
 * customer reading `$191` on the page and `$190.50` in their inbox.
 */

/** Minor units in one major unit. */
const MINOR_PER_UNIT = 100;

/**
 * The Intl locale a language counts in — `ar-EG`, never plain `ar`.
 *
 * `Intl.NumberFormat('ar')` gives **Latin** digits and `'ar-EG'` gives Arabic-Indic ones, which
 * is the measurement `TP-39` had to make rather than assume. An email that printed `1,900` to an
 * Arabic reader would look almost right.
 */
const NUMBER_LOCALE: Record<Language, string> = { en: 'en-US', ar: 'ar-EG' };

/**
 * The locale **prose** reads in, which is a different answer and not a slip.
 *
 * English money is `en-US`, because `$1,340` is what a dollar price looks like and `en-GB` makes
 * it `US$1,340`. English prose on this product is British: `18 November 2026`, not
 * `November 18, 2026`. The website keeps the same two maps for the same reason, and this spec
 * caught the difference on its first run by being written with one.
 */
const PROSE_LOCALE: Record<Language, string> = { en: 'en-GB', ar: 'ar-EG' };

/**
 * `$1,340`, or `١٬٣٤٠ US$` in Arabic.
 *
 * Whole units and no decimals, which is what the website prints: every rounding in the pricing
 * engine lands on a whole dollar (`D43`), and an email that disagreed with the page about the
 * amount would be the one email nobody could explain.
 */
export function formatMoney(minor: number, currency: string, language: Language = DEFAULT_LANGUAGE): string {
  return new Intl.NumberFormat(NUMBER_LOCALE[language], {
    style: 'currency',
    currency,
    maximumFractionDigits: 0,
  }).format(minor / MINOR_PER_UNIT);
}

/**
 * A trip date as a person reads it: `18 November 2026`, or `١٨ نوفمبر ٢٠٢٦`.
 *
 * Takes the `YYYY-MM-DD` a `date` column holds and reads it as a calendar day, never a moment:
 * `new Date('2026-11-18')` is midnight **UTC**, which is the previous evening west of Greenwich
 * and would print the wrong day (`D12`).
 */
export function formatDay(isoDay: string, language: Language = DEFAULT_LANGUAGE): string {
  const [year, month, day] = isoDay.split('-').map(Number);
  if (!year || !month || !day) return isoDay;

  return new Intl.DateTimeFormat(PROSE_LOCALE[language], {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(new Date(Date.UTC(year, month - 1, day)));
}

/**
 * A plain count, in the reader's own digits.
 *
 * Found by reading an email that had been sent: the date said `٢٦ ديسمبر ٢٠٢٦` and the seat count
 * beside it said `4`, because the date went through `Intl` and the number went through `String()`.
 * Two digit systems in one sentence is the kind of thing only a reader of that language notices.
 */
export function formatCount(value: number, language: Language): string {
  return new Intl.NumberFormat(NUMBER_LOCALE[language] ?? NUMBER_LOCALE[DEFAULT_LANGUAGE]).format(value);
}

/**
 * A deadline as a person reads it: `28 December 2026 at 23:00` in Cairo.
 *
 * Unlike `formatDay`, which reads a `date` column as a calendar day, this takes a **moment** and
 * shows the time with it. A waitlist offer lapses 24 hours after it was made (`TP-78`), so one
 * made at 23:00 dies at 23:00 the next evening — printing only the day would tell that reader
 * "28 December" and let them believe they had until midnight.
 *
 * Cairo, because that is the only clock this business keeps (`D12`). **The clock itself is left
 * to the locale**: British English reads 24-hour and Egyptian Arabic reads 12-hour with ص/م, and
 * each is what its reader expects.
 *
 * Named to match `formatCairoMoment` in the frontend's own shared package, which was written
 * first, for a held booking. The two workspaces share no code by design, so the twin is a copy —
 * but a copy under another name is how `formatCount` and `formatNumber` ended up being the same
 * function with two spellings.
 *
 * **The two agree on the instant and not on the wording**, and that is deliberate rather than
 * drift: the website reads `Mon, 28 Dec 2026, 23:00` because its own `formatDay` is short-form
 * throughout, and an email reads `28 December 2026 at 23:00` because this package's `formatDay`
 * is long-form throughout. A deadline that matched the other workspace's house style would be
 * the one date in its own document that did not match the rest of it.
 */
export function formatCairoMoment(at: Date, language: Language = DEFAULT_LANGUAGE): string {
  return new Intl.DateTimeFormat(PROSE_LOCALE[language], {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    timeZone: CAIRO_TIME_ZONE,
  }).format(at);
}
