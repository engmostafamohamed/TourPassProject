import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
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

/**
 * Every message a component asks for, and whether the two files answer it (`TP-49`).
 *
 * The check above says the two files **agree**; this one says they are **asked** the right
 * questions. A key no file has renders as the key path itself — `trip.status.confirmed` printed
 * where a status should be — and nothing else reports it: i18next falls back silently, which is
 * right at run time and useless as a warning. The website has had this guard since `TP-39`,
 * which it added after finding `booking.adultsMany` printed on a live page; this app did not,
 * and the trip page is the first here to build a key from a variable at all.
 *
 * Keys here are full dotted paths against one default namespace — `t('trip.total')` — so there
 * are no namespaces to resolve, which is why this is a dozen lines and the website's is fifty.
 */

const I18N_DIR = import.meta.dirname;
const APP_SRC = join(I18N_DIR, '..', '..');

function sourceFiles(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) return sourceFiles(path);

    return /\.tsx?$/.test(entry.name) && !entry.name.endsWith('.spec.ts') && !entry.name.endsWith('.spec.tsx')
      ? [path]
      : [];
  });
}

const SOURCES = sourceFiles(APP_SRC).map((file) => ({
  file: file.slice(APP_SRC.length + 1).replace(/\\/g, '/'),
  text: readFileSync(file, 'utf8'),
}));

/**
 * The names in `{ from: …, to: … }`, and only those.
 *
 * **Splitting on commas is wrong and said so on its first nested call** (`TP-51`): a value like
 * `formatDay(invoice.startDate, language, 'full')` has commas of its own, so `language` came out
 * as a placeholder the message was then blamed for not filling. A name here is a `word:` that is
 * not inside brackets of any kind.
 */
function placeholderNames(values: string): string[] {
  let depth = 0;
  const names: string[] = [];

  for (const [, name, bracket] of values.matchAll(/(\w+)\s*:|([([{\])}])/g)) {
    if (bracket !== undefined) depth += '([{'.includes(bracket) ? 1 : -1;
    else if (depth === 0 && name !== undefined) names.push(name);
  }

  return names;
}

/** `t('trip.total')` — a literal key, with the names it fills in. */
const ASKS = SOURCES.flatMap(({ file, text }) =>
  [...text.matchAll(/\bt\('([\w.]+)'(?:,\s*\{([^}]*)\})?\s*\)/g)].map((match) => ({
    file,
    key: match[1] as string,
    values: placeholderNames(match[2] ?? ''),
  })),
);

/**
 * `` t(`trip.status.${trip.status}`) ``, as the pattern its key must match.
 *
 * The literal pieces either side of the `${…}` are what is certain; `\w+` stands in for the rest.
 * It cannot say that *every* member of the family exists — nothing can, short of knowing what the
 * variable holds — but it catches a whole family nobody wrote, and a family written in one
 * language only is caught by the test above.
 */
const BUILT = SOURCES.flatMap(({ file, text }) =>
  [...text.matchAll(/\bt\(`([\w.]*\$\{[^`]*)`\)/g)].map((match) => ({
    file,
    pattern: new RegExp(`^${(match[1] as string).replace(/\$\{[^}]*\}/g, '\\w+')}$`),
  })),
);

describe('the messages the screens ask for', () => {
  it('reads the whole app, so a pass here means something', () => {
    expect(SOURCES.length).toBeGreaterThan(15);
    expect(ASKS.length).toBeGreaterThan(20);
  });

  it.each(['en', 'ar'] as const)('%s answers every key a screen asks for', (language) => {
    const keys = new Set(keysOf(language === 'en' ? en : ar));
    const missing = ASKS.filter((ask) => !keys.has(ask.key)).map((ask) => `${ask.file}: ${ask.key}`);

    expect(missing).toEqual([]);
  });

  it.each(['en', 'ar'] as const)('%s fills in every placeholder a screen passes', (language) => {
    const file = language === 'en' ? en : ar;
    const wrong = ASKS.filter((ask) => {
      const message = valueAt(file, ask.key);
      if (typeof message !== 'string') return false;

      return ask.values.some((name) => !message.includes(`{{${name}}}`));
    }).map((ask) => `${ask.file}: ${ask.key}`);

    expect(wrong).toEqual([]);
  });

  it.each(['en', 'ar'] as const)('%s has a key for every family a screen builds', (language) => {
    const keys = keysOf(language === 'en' ? en : ar);
    const empty = BUILT.filter((built) => !keys.some((key) => built.pattern.test(key))).map(
      (built) => `${built.file}: nothing matches ${built.pattern.source}`,
    );

    expect(empty).toEqual([]);
  });
});
