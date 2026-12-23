import { describe, expect, it } from 'vitest';

import { DEFAULT_LANGUAGE, isLanguage, LANGUAGES } from './language.js';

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
