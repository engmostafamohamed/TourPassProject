import { describe, expect, it } from 'vitest';

import {
  DEFAULT_LANGUAGE,
  LANGUAGES,
  LANGUAGE_LOCALE,
  LANGUAGE_NAME,
  directionOf,
  isLanguage,
  languageFrom,
} from './language';

/**
 * The language facts both the website and the dashboards read.
 *
 * Written for `apps/dashboards` by `TP-272` and moved here by `TP-39`, with the half that was
 * about *that app's* two message files left behind in `messages.spec.ts` — those tests are about
 * two particular files, these are about what a language is.
 */
describe('the interface language', () => {
  describe('directionOf', () => {
    it('runs Arabic right to left and English left to right', () => {
      expect(directionOf('ar')).toBe('rtl');
      expect(directionOf('en')).toBe('ltr');
    });

    it.each(LANGUAGES)('answers for %s', (language) => {
      expect(['ltr', 'rtl']).toContain(directionOf(language));
    });
  });

  describe('languageFrom', () => {
    it('uses what they chose last, whatever the browser says', () => {
      expect(languageFrom('ar', ['en-GB', 'en'])).toBe('ar');
    });

    it('reads a regional tag, which is what a browser actually sends', () => {
      // An Egyptian browser sends `ar-EG`, never a bare `ar`.
      expect(languageFrom(null, ['ar-EG', 'en-US'])).toBe('ar');
      expect(languageFrom(null, ['en-GB'])).toBe('en');
    });

    it('takes the first language it knows, in the browser’s own order', () => {
      expect(languageFrom(null, ['de-DE', 'fr', 'ar-EG', 'en'])).toBe('ar');
    });

    it('falls back to the default when nothing matches', () => {
      expect(languageFrom(null, ['de', 'fr'])).toBe(DEFAULT_LANGUAGE);
      expect(languageFrom('klingon', [])).toBe(DEFAULT_LANGUAGE);
    });
  });

  describe('isLanguage', () => {
    it.each([['en'], ['ar']])('accepts %s', (value) => {
      expect(isLanguage(value)).toBe(true);
    });

    it.each([['es'], [''], [null], [undefined], [1]])('refuses %s', (value) => {
      expect(isLanguage(value)).toBe(false);
    });
  });

  describe('what each language is called', () => {
    it('names every language in its own tongue', () => {
      // "Arabic" on an English page is no help to somebody looking for العربية, which is the
      // whole reason a language switch exists.
      expect(LANGUAGE_NAME.ar).toBe('العربية');
      expect(LANGUAGE_NAME.en).toBe('English');
    });

    it('gives every language a name and a locale, so a new one cannot arrive half-described', () => {
      for (const language of LANGUAGES) {
        expect(LANGUAGE_NAME[language]).toBeTruthy();
        expect(LANGUAGE_LOCALE[language]).toMatch(/^[a-z]{2}-[A-Z]{2}$/);
      }
    });

    it('formats Arabic as Egypt does, which is what the prototype picks', () => {
      expect(LANGUAGE_LOCALE.ar).toBe('ar-EG');
    });
  });
});
