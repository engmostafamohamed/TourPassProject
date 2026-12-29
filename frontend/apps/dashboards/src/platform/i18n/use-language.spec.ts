import { describe, expect, it, vi } from 'vitest';

import { useLanguage } from './use-language';

/**
 * `TP-54`. The one place that turns i18next's string into one of the two languages we ship.
 *
 * It is a hook with no state, so it is called through a stubbed `react-i18next` rather than
 * rendered: what is being tested is the narrowing, and a tree around it would only make the test
 * slower without making it say more.
 */
vi.mock('react-i18next', () => ({ useTranslation: () => ({ i18n: { language: current } }) }));

let current = 'en';

describe('useLanguage', () => {
  it.each(['en', 'ar'])('passes through %s, a language we ship', (language) => {
    current = language;

    expect(useLanguage()).toBe(language);
  });

  /** A regional tag is still that language — the whole reason it goes through `languageFrom`. */
  it.each([
    ['en-GB', 'en'],
    ['ar-EG', 'ar'],
  ])('reads %s as %s', (tag, language) => {
    current = tag;

    expect(useLanguage()).toBe(language);
  });

  /**
   * The case the open-coded ternary got right by accident and this gets right on purpose: a
   * language we do not ship must not become Arabic, and must not throw either.
   */
  it.each(['fr', 'cimode', ''])('falls back to English for %s', (language) => {
    current = language;

    expect(useLanguage()).toBe('en');
  });
});
