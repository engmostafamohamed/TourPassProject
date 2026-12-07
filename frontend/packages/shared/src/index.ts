/**
 * Code shared by the four frontend apps: formatting, i18n helpers, hooks. No UI components.
 *
 * What lands here and when (docs/structure/structure.txt):
 *   i18n/    locales and their direction, { en, ar } text with a fallback   with the first screens
 *   format/  money, date (Cairo time, Arabic digits), number, phone         with the first screens
 *   hooks/   use-debounce, use-countdown, use-url-state, use-media-query     with the first screens
 */

/** Semantic version of the frontend workspace, shown by every app. Mirrors BACKEND_VERSION. */
export const FRONTEND_VERSION = '0.0.0';
