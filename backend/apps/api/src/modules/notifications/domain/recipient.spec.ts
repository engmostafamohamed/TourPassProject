import { describe, expect, it } from 'vitest';

import { languageFor } from './recipient.js';

describe('languageFor', () => {
  it('writes in the language the customer chose', () => {
    expect(languageFor({ email: 'a@example.com', locale: 'ar' })).toBe('ar');
  });

  it('reads a locale that was stored loosely', () => {
    // `customers.locale` is a plain String column, so it holds whatever was written to it.
    expect(languageFor({ email: 'a@example.com', locale: ' AR ' })).toBe('ar');
  });

  it.each([
    ['a language we do not publish', 'fr'],
    ['an empty string', ''],
    ['nothing at all', null],
    ['a column that was never read', undefined],
  ])('falls back to English for %s', (_case, locale) => {
    expect(languageFor({ email: 'a@example.com', locale })).toBe('en');
  });
});
