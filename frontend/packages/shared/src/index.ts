/**
 * Code shared by the four frontend apps: formatting, i18n helpers, hooks. No UI components.
 *
 * What lands here and when (docs/structure/structure.txt):
 *   i18n/    locales and their direction  ← here (TP-39); { en, ar } text with a fallback, later
 *   format/  money  ← here (TP-36); date, number, phone with the screens that need them
 *   hooks/   use-debounce, use-countdown, use-url-state, use-media-query     with the first screens
 */

export { cairoInstant, cairoLocalValue, cairoOffset } from './format/cairo';
export {
  formatCairoDay,
  formatCairoMoment,
  formatDay,
  formatList,
  formatMoney,
  formatNumber,
  formatPercent,
  formatRating,
  type DayStyle,
  type MoneyLocale,
} from './format/money';
export { pickText, pickTextOrNull, type Translated } from './i18n/text';
export {
  LANGUAGES,
  LANGUAGE_PROSE_LOCALE,
  LANGUAGE_LOCALE,
  LANGUAGE_NAME,
  DEFAULT_LANGUAGE,
  directionOf,
  isLanguage,
  languageFrom,
  type Language,
} from './i18n/language';

/** Semantic version of the frontend workspace, shown by every app. Mirrors BACKEND_VERSION. */
export const FRONTEND_VERSION = '0.0.0';
