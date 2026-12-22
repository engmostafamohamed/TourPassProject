/**
 * Which language an interface is in, which way it runs, and what to call it.
 *
 * **Shared by the website and the three dashboards since `TP-39`.** It was written for
 * `apps/dashboards` by `TP-272`, whose own comment said `TP-39` was where this would be decided;
 * when the website needed the same answers the choice was one file here or two copies drifting
 * apart, and this project has written down what two copies cost often enough.
 *
 * It needs no library. These are the decisions; `next-intl` on the website and `i18next` in the
 * dashboards are two different deliveries of them, and neither has to start before a caller can
 * ask which way Arabic runs.
 *
 * **`v1.0.0` is English and Arabic**, which is what `TP-39`'s acceptance criteria name. The
 * prototype's `tour-i18n.js` holds a catalogue of 27 and the seed switches on Spanish, German
 * and French, but those are an *overlay over the English* written in the Admin — a different
 * feature with a different table (`cms.prisma`, keyed `[textKey, locale]`). Four of the
 * catalogue's languages are right-to-left, which is why `direction` is a property of a language
 * here rather than an `=== 'ar'` written at each place that needs it.
 */

export const LANGUAGES = ['en', 'ar'] as const;

export type Language = (typeof LANGUAGES)[number];

/** The ones written right to left. Three more of the prototype's 27 are (`he`, `fa`, `ur`). */
const RTL: ReadonlySet<string> = new Set(['ar']);

export const DEFAULT_LANGUAGE: Language = 'en';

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

/**
 * What each language calls itself, and the locale its numbers and dates are formatted with.
 *
 * **In itself, never translated.** Somebody looking for Arabic on an English page is looking for
 * "العربية"; "Arabic" is no help to them, which is the whole point of a language switch. Both
 * spellings and both locales are the prototype's own (`design/tour-i18n.js`), where `ar` carries
 * `loc: 'ar-EG'` — Egypt's grouping separator, the same one `formatMoney` picks.
 */
export const LANGUAGE_NAME: Record<Language, string> = {
  en: 'English',
  ar: 'العربية',
};

/** The Intl locale each language formats numbers and money with. */
export const LANGUAGE_LOCALE: Record<Language, string> = {
  en: 'en-US',
  ar: 'ar-EG',
};

/**
 * The Intl locale each language writes **prose** in — dates and lists — which is not the same
 * answer as the one above.
 *
 * English money is `en-US`, because the prototype says so and because `$1,340` is what a dollar
 * price looks like. English *prose* on this site is British: it writes "programmes", "licence"
 * and `19 Dec 2026`, and has done on every departure list and booking summary since `TP-33`.
 * `en-US` would turn all of those dates into `Dec 19, 2026` and put an Oxford comma in every
 * list. Two maps with the reason written down beats one map and a silent change of voice.
 */
export const LANGUAGE_PROSE_LOCALE: Record<Language, string> = {
  en: 'en-GB',
  ar: 'ar-EG',
};
