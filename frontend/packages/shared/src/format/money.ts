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

import { LANGUAGE_PROSE_LOCALE, LANGUAGE_LOCALE, type Language } from '../i18n/language';

/** Minor units in one major unit. The same two the backend counts in. */
const MINOR_PER_UNIT = 100;

/**
 * The language a figure is read in.
 *
 * It was `'en' | 'ar'` written out by hand here; `TP-39` made it `Language`, so adding a third
 * language is one list and not two. The alias stays because every call site names it.
 */
export type MoneyLocale = Language;

/**
 * The Intl locale a language counts in — `ar-EG`, never plain `ar`.
 *
 * The difference is the whole reason this lives in one function: `Intl.NumberFormat('ar')`
 * gives **Latin** digits, and `'ar-EG'` gives Arabic ones. A page that asked for `'ar'` would
 * have read `1,900` to an Arabic-reading visitor and looked almost right.
 */
function intlLocale(locale: MoneyLocale): string {
  return LANGUAGE_LOCALE[locale];
}

/**
 * `$1,340`, or `١٬٣٤٠ US$` in Arabic.
 *
 * Arabic uses its own digits, which is what an Arabic-reading visitor expects and what the
 * prototype does. The locale is `ar-EG` rather than plain `ar` so the grouping separator is
 * Egypt's.
 */
export function formatMoney(minor: number, currency: string, locale: MoneyLocale = 'en'): string {
  return new Intl.NumberFormat(intlLocale(locale), {
    style: 'currency',
    currency,
    maximumFractionDigits: 0,
  }).format(minor / MINOR_PER_UNIT);
}

/** A percentage as a person reads it: `25% off`. Negative is not a discount and is refused. */
export function formatPercent(pct: number, locale: MoneyLocale = 'en'): string {
  return new Intl.NumberFormat(intlLocale(locale), {
    style: 'percent',
    maximumFractionDigits: 1,
  }).format(Math.max(pct, 0) / 100);
}

/**
 * A plain count, in the reader's digits: `1,900` or `١٬٩٠٠`.
 *
 * For the numbers a page computes — how many programmes a city has, how many seats are left.
 * The prototype writes Arabic-Indic digits into its own Arabic copy (`١٩٠٠ مسافر`), so a figure
 * the page works out has to match the ones around it or the same sentence carries two
 * alphabets.
 */
export function formatNumber(value: number, locale: MoneyLocale = 'en'): string {
  return new Intl.NumberFormat(intlLocale(locale)).format(value);
}

/**
 * A review score, always to one decimal: `4.9`, `5.0`, `٤٫٩`.
 *
 * Its own function rather than an option on `formatNumber`, because the rule is about ratings
 * and not about numbers: `5` and `5.0` are the same quantity and only one of them reads as a
 * score out of five. The prototype prints `4.9/5` the same way.
 */
export function formatRating(value: number, locale: MoneyLocale = 'en'): string {
  return new Intl.NumberFormat(intlLocale(locale), {
    minimumFractionDigits: 1,
    maximumFractionDigits: 1,
  }).format(value);
}

/**
 * How much of a trip date to show. The three shapes the site actually renders.
 *
 * `day` for a summary line, `weekday` for a list of dates to choose between — which day of the
 * week it falls on is half the decision — and `long` for the panel that has room for it.
 */
export type DayStyle = 'day' | 'weekday' | 'full' | 'long' | 'dayMonth';

const DAY_OPTIONS: Record<DayStyle, Intl.DateTimeFormatOptions> = {
  day: { day: 'numeric', month: 'short', year: 'numeric' },
  weekday: { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' },
  full: { day: 'numeric', month: 'long', year: 'numeric' },
  long: { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' },
  dayMonth: { day: 'numeric', month: 'long' },
};

/**
 * A trip date as a person reads it: `19 Dec 2026`, or `١٩ ديسمبر ٢٠٢٦`.
 *
 * **It replaced five copies of itself.** The website had a private `en-GB` formatter in the
 * departures list, the booking summary, the add-ons step, the date step and the confirmation —
 * every one of them hard-coded to English, so no amount of translating the words around them
 * would have turned a date Arabic.
 *
 * Takes the `YYYY-MM-DD` the API sends and reads it as a calendar day, never a moment: trip
 * dates are `date` columns (`D12`) and `new Date('2026-12-22')` is midnight **UTC**, which is
 * the previous evening west of Greenwich and would print the wrong day.
 */
export function formatDay(isoDay: string, locale: MoneyLocale = 'en', style: DayStyle = 'day'): string {
  const [year, month, day] = isoDay.split('-').map(Number);
  if (!year || !month || !day) return isoDay;

  return new Intl.DateTimeFormat(LANGUAGE_PROSE_LOCALE[locale], {
    ...DAY_OPTIONS[style],
    timeZone: 'UTC',
  }).format(new Date(Date.UTC(year, month - 1, day)));
}

/**
 * "English, Arabic and French", or "الإنجليزية والعربية والفرنسية".
 *
 * `Intl.ListFormat` rather than `join(', ')`, because the separator is part of the language:
 * Arabic uses `،` and puts `و` before the last item with no comma at all. Joining with a
 * hard-coded comma reads as a list typed by somebody who does not write Arabic, which is
 * exactly what the page was doing.
 *
 * `type` is `'unit'` for a list that is **not all of them** — the first three nights an add-on is
 * sold on, with more behind them. "A, B and C" promises the list ended; "A, B, C" does not, which
 * is the only honest thing to print before an ellipsis.
 */
export function formatList(
  items: readonly string[],
  locale: MoneyLocale = 'en',
  type: 'conjunction' | 'unit' = 'conjunction',
): string {
  return new Intl.ListFormat(LANGUAGE_PROSE_LOCALE[locale], { style: 'long', type }).format(items);
}

/**
 * The Cairo day an instant falls on: `14 February 2027`.
 *
 * For a `timestamptz` — when a review was written, when a deal ends — as against `formatDay`,
 * which is for a `date` column with no time in it at all. The zone is **named**, not taken from
 * the reader, because these pages render on the server: the reader's zone is not known there,
 * and guessing it would date the same review differently in the HTML and after hydration
 * (`D12`).
 */
export function formatCairoDay(
  instant: string,
  locale: MoneyLocale = 'en',
  style: DayStyle = 'full',
): string {
  const at = new Date(instant);
  if (Number.isNaN(at.getTime())) return instant;

  return new Intl.DateTimeFormat(LANGUAGE_PROSE_LOCALE[locale], {
    ...DAY_OPTIONS[style],
    timeZone: 'Africa/Cairo',
  }).format(at);
}

/**
 * A Cairo moment, to the minute: `Sat, 6 Mar 2027, 14:00`, or `السبت، ٦ مارس ٢٠٢٧، ٢:٠٠ م`.
 *
 * Its own function rather than a `DayStyle`, because a held booking is the one thing on these
 * pages where the **time** is the information: "held until Saturday" tells a visitor nothing
 * about whether they have two hours or twenty. The clock is left to the locale — British English
 * reads 24-hour and Egyptian Arabic reads 12-hour with ص/م, and both are what their reader
 * expects. The zone is Cairo and is named, for the reason `formatCairoDay` gives.
 */
export function formatCairoMoment(instant: string, locale: MoneyLocale = 'en'): string {
  const at = new Date(instant);
  if (Number.isNaN(at.getTime())) return instant;

  return new Intl.DateTimeFormat(LANGUAGE_PROSE_LOCALE[locale], {
    ...DAY_OPTIONS.weekday,
    hour: '2-digit',
    minute: '2-digit',
    timeZone: 'Africa/Cairo',
  }).format(at);
}
