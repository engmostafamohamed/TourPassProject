import { DEFAULT_LANGUAGE, LANGUAGES, directionOf } from '@tourpass/shared';
import { describe, expect, it } from 'vitest';

import { getPathname } from './navigation';
import { routing } from './routing';

/**
 * `TP-39` / `UC-W07`: which languages the site answers in, and where each one lives.
 *
 * Small, but it guards the one thing that cannot be seen by reading either file: the routing
 * list and `@tourpass/shared`'s list are **the same list**, so adding a language in one place
 * cannot leave the other behind. `tour-i18n.js` holds a catalogue of 27 and three of them are
 * already switched on in the seed, so a third language is a question of when.
 */
describe('the locale routing', () => {
  it('answers in exactly the languages the project declares', () => {
    expect([...routing.locales]).toEqual([...LANGUAGES]);
    expect(routing.defaultLocale).toBe(DEFAULT_LANGUAGE);
  });

  it('leaves English where it has always been and puts Arabic under a prefix', () => {
    // Every English address the site has published since `TP-33` has no prefix. Moving them
    // would break every link to them, which is why the strategy is `as-needed` and not `always`.
    expect(routing.localePrefix).toBe('as-needed');
    expect(getPathname({ href: '/programs/cairo4', locale: 'en' })).toBe('/programs/cairo4');
    expect(getPathname({ href: '/programs/cairo4', locale: 'ar' })).toBe('/ar/programs/cairo4');
  });

  it('knows which way each language runs', () => {
    // `dir` goes on `<html>` and nowhere else: it has to be above everything for a page to
    // mirror. Four of the prototype's 27 languages are right-to-left, so `=== 'ar'` written at
    // each site is the version that breaks on the fifth.
    expect(directionOf('en')).toBe('ltr');
    expect(directionOf('ar')).toBe('rtl');
  });
});
