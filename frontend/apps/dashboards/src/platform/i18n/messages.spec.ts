import { describe, expect, it } from 'vitest';

import ar from './ar.json';
import en from './en.json';

/**
 * `TP-272`. The dashboards' own two translation files say the same things.
 *
 * Split out of `language.spec.ts` by `TP-39`, which moved the language facts themselves into
 * `@tourpass/shared` for the website to share. These tests stay here because they are about
 * *these two files*; the website has its own pair and its own copy of this spec. The dozen lines
 * of key-walking below are duplicated there rather than shared: a test helper in a shipped
 * package is machinery in the wrong place, and the helper is shorter than the import would be.
 */

/** Every leaf key of a nested translation file, as `a.b.c`. */
function keysOf(value: unknown, path = ''): string[] {
  if (typeof value !== 'object' || value === null) return [path];

  return Object.entries(value).flatMap(([key, child]) => keysOf(child, path === '' ? key : `${path}.${key}`));
}

/** The value at `a.b.c` in a nested translation file. */
function valueAt(file: unknown, path: string): unknown {
  return path
    .split('.')
    .reduce<unknown>(
      (node, key) => (typeof node === 'object' && node !== null ? Reflect.get(node, key) : undefined),
      file,
    );
}

describe('the dashboards’ two translation files', () => {
  /**
   * The one that matters. A key only English has renders as the key itself — `signIn.submit`
   * printed on the button — and nothing else reports it: i18next falls back silently, which is
   * the right behaviour at run time and useless as a warning.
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
      // A language is named in its own tongue in both files, so `language.en` is "English" and
      // `language.ar` is "العربية" whichever file you open. That is the point of a language
      // switch: you can find your own language in a page you cannot read.
      return !key.startsWith('language.') && valueAt(ar, key) === english[key];
    });

    expect(untranslated).toEqual([]);
  });
});
