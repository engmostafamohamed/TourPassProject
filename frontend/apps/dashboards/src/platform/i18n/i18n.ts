import i18next from 'i18next';
import { initReactI18next } from 'react-i18next';

import ar from './ar.json';
import en from './en.json';
import { DEFAULT_LANGUAGE, type Language, directionOf, languageFrom } from '@tourpass/shared';

/**
 * Where this app remembers the choice.
 *
 * It stays here rather than in `@tourpass/shared` because it is this app's storage and not a
 * fact about languages: the website remembers the same choice in a cookie `next-intl` owns, so
 * a shared constant would describe neither of them.
 */
const LANGUAGE_KEY = 'tp.lang';

/**
 * The interface's own words, in English and Arabic (`react-i18next`, `D29`).
 *
 * This is the **interface** copy only. Everything a traveller reads that comes out of the
 * database — a programme's name, a city, a place — carries its own `{ en, ar }` and arrives
 * translated from the API, so none of it is in these files.
 *
 * Both files are loaded at startup rather than fetched. They are a few kilobytes, and a sign-in
 * form whose labels arrive after a round trip shows an empty form first.
 */
export async function startI18n(): Promise<void> {
  const language = languageFrom(
    localStorage.getItem(LANGUAGE_KEY),
    typeof navigator === 'undefined' ? [] : navigator.languages,
  );

  await i18next.use(initReactI18next).init({
    resources: { en: { translation: en }, ar: { translation: ar } },
    lng: language,
    fallbackLng: DEFAULT_LANGUAGE,
    // React escapes everything it renders, so i18next escaping again turns an apostrophe into
    // `&#39;` on the screen.
    interpolation: { escapeValue: false },
  });

  applyLanguage(language);
}

/**
 * Switches the language and remembers it.
 *
 * `lang` and `dir` go on `<html>`, not on a wrapper: a screen reader picks the language off the
 * document, and `dir` has to be above everything for the page to mirror — including the
 * scrollbar and anything rendered in a portal.
 */
export async function changeLanguage(language: Language): Promise<void> {
  await i18next.changeLanguage(language);
  localStorage.setItem(LANGUAGE_KEY, language);
  applyLanguage(language);
}

function applyLanguage(language: Language): void {
  document.documentElement.lang = language;
  document.documentElement.dir = directionOf(language);
}
