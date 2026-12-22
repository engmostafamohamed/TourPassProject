import { DEFAULT_LANGUAGE, type Language } from './language';

/**
 * Text the API stores in both languages: a `jsonb { en, ar }` column, as every traveller-facing
 * column in the schema is.
 */
export interface Translated {
  en: string;
  ar: string;
}

/**
 * One language out of a translated column, falling back to English.
 *
 * **The fallback is the prototype's own architecture, not a convenience.** `tour-i18n.js` says
 * it in its header: anything missing stays English, "so a half translated language still reads".
 * A programme whose Arabic title nobody has written yet must show its English title, not an
 * empty heading — and the seed has rows exactly like that.
 *
 * It is the only thing on the site that reads a translated column. Every `city.name.en` written
 * by hand was a page that could never be Arabic, and there were twenty-three of them.
 */
export function pickText(text: Translated, language: Language): string {
  const wanted = text[language];

  return wanted.trim() === '' ? text[DEFAULT_LANGUAGE] : wanted;
}

/** The same, for a column that may be null — a blurb, a place's body, an alt text. */
export function pickTextOrNull(text: Translated | null | undefined, language: Language): string | null {
  if (!text) return null;
  const picked = pickText(text, language);

  return picked.trim() === '' ? null : picked;
}
