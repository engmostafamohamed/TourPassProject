import { type Language, languageFrom } from '@tourpass/shared';
import { useTranslation } from 'react-i18next';

/**
 * Which language the interface is in, as one of the two this product ships (`D50`).
 *
 * **It exists because the same comparison had been written out seven times.** `i18n.language ===
 * 'ar' ? 'ar' : 'en'` was in six client pages and about to be in the admin shell, and it is the
 * comparison `CLAUDE.md` warns about by name: four of the prototype's 27 languages run right to
 * left, so a line that asks *"is it Arabic"* is a line that breaks on the fifth. Asking *"which
 * of the languages we ship is this"* does not.
 *
 * `i18n.language` is a string because i18next lets anything be set, and `languageFrom` is the one
 * rule that narrows one — the same function `startI18n` chose the language with, so a regional
 * tag like `ar-EG` lands where it should rather than on the default. It falls back to English
 * rather than throwing: a page is better in the wrong language than not at all.
 */
export function useLanguage(): Language {
  const { i18n } = useTranslation();

  return languageFrom(i18n.language, [i18n.language]);
}
