import { describe, expect, it } from 'vitest';

import ar from './ar.json';
import en from './en.json';
import { DEFAULT_LANGUAGE, LANGUAGES, directionOf, isLanguage, languageFrom } from './language.js';

/** Every leaf key of a nested translation file, as `a.b.c`. */
function keysOf(value: unknown, path = ''): string[] {
  if (typeof value !== 'object' || value === null) return [path];

  return Object.entries(value).flatMap(([key, child]) => keysOf(child, path === '' ? key : `${path}.${key}`));
}

describe('TP-272: the interface language', () => {
  describe('the two translation files', () => {
    /**
     * The one that matters. A key only English has renders as the key itself — `signIn.submit`
     * printed on the button — and nothing else reports it: i18next falls back silently, which
     * is the right behaviour at run time and useless as a warning.
     */
    it('say the same things', () => {
      expect(keysOf(ar).sort()).toEqual(keysOf(en).sort());
    });

    it('has something to say', () => {
      expect(keysOf(en).length).toBeGreaterThan(20);
    });

    it('leaves no Arabic value as its English original', () => {
      const english = Object.fromEntries(keysOf(en).map((k) => [k, valueAt(en, k)]));
      const untranslated = keysOf(ar).filter((key) => {
        const value = valueAt(ar, key);
        // A language is named in its own tongue in both files, so `language.en` is "English"
        // and `language.ar` is "العربية" whichever file you open. That is the point of a
        // language switch: you can find your own language in a page you cannot read.
        return !key.startsWith('language.') && value === english[key];
      });

      expect(untranslated).toEqual([]);
    });
  });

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
});

/** The value at `a.b.c` in a nested translation file. */
function valueAt(file: unknown, path: string): unknown {
  return path
    .split('.')
    .reduce<unknown>(
      (node, key) => (typeof node === 'object' && node !== null ? Reflect.get(node, key) : undefined),
      file,
    );
}
