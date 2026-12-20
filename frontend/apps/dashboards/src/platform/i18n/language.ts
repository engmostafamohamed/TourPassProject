/**
 * Which language the interface is in, and which way it runs.
 *
 * Separate from `i18n.ts` so these can be asked a question without starting i18next: they are
 * the decisions, and the library is the delivery.
 *
 * **`v1.0.0` is English and Arabic.** The prototype's `tour-i18n.js` holds a catalogue of 27 and
 * the seed switches on Spanish, German and French, but those are an *overlay over the English*
 * written in the Admin (`CLAUDE.md`, and `TP-39` is where that is decided). Four of the
 * catalogue's languages are right-to-left, which is why `direction` is a property of the
 * language here rather than an `=== 'ar'` written at each place that needs it.
 */

export const LANGUAGES = ['en', 'ar'] as const;

export type Language = (typeof LANGUAGES)[number];

/** The ones written right to left. */
const RTL: ReadonlySet<string> = new Set(['ar']);

export const DEFAULT_LANGUAGE: Language = 'en';

/** Where the chosen language is kept between visits. */
export const LANGUAGE_KEY = 'tp.lang';

/** `rtl` or `ltr`, for `<html dir>`. */
export function directionOf(language: Language): 'ltr' | 'rtl' {
  return RTL.has(language) ? 'rtl' : 'ltr';
}

export function isLanguage(value: unknown): value is Language {
  return typeof value === 'string' && (LANGUAGES as readonly string[]).includes(value);
}

/**
 * The language to start in: what they chose last, else what their browser asks for, else English.
 *
 * The browser sends tags like `ar-EG` and `en-GB`, so only the part before the dash is compared —
 * an Egyptian browser must not fall through to English because the tag is not exactly `ar`.
 */
export function languageFrom(stored: string | null, preferred: readonly string[]): Language {
  if (isLanguage(stored)) return stored;

  for (const tag of preferred) {
    const base = tag.split('-')[0]?.toLowerCase();
    if (isLanguage(base)) return base;
  }

  return DEFAULT_LANGUAGE;
}
