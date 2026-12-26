import { describe, expect, it } from 'vitest';

import { DEFAULT_LANGUAGE, directionOf, isLanguage, LANGUAGES } from './language.js';

describe('the languages this product is written in', () => {
  it('TP-103 ships exactly the two D50 chose', () => {
    expect([...LANGUAGES]).toEqual(['en', 'ar']);
  });

  it('TP-103 defaults to one of them', () => {
    expect(LANGUAGES).toContain(DEFAULT_LANGUAGE);
  });

  it.each(['fr', 'EN', '', 'en-GB', 'klingon'])('TP-103 does not accept %j', (value) => {
    expect(isLanguage(value)).toBe(false);
  });

  it.each([null, undefined, 1, {}, ['en']])('TP-103 does not accept %j either', (value) => {
    expect(isLanguage(value)).toBe(false);
  });

  it.each(LANGUAGES)('TP-103 accepts %s', (value) => {
    expect(isLanguage(value)).toBe(true);
  });
});

describe('which way a language runs', () => {
  it('TP-51 mirrors Arabic and nothing else of the two', () => {
    expect(directionOf('ar')).toBe('rtl');
    expect(directionOf('en')).toBe('ltr');
  });

  it('TP-51 answers for every language this product ships', () => {
    // So a third language added to `LANGUAGES` cannot arrive with no direction: whatever it is,
    // it is one of the two, and the day it is Persian or Urdu the set is where that is said.
    for (const language of LANGUAGES) {
      expect(['ltr', 'rtl']).toContain(directionOf(language));
    }
  });
});
