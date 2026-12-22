import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

import { LANGUAGES } from '@tourpass/shared';

import { MESSAGES } from '../test/intl';

/**
 * `TP-39`: the two message catalogues, and what the pages actually ask of them.
 *
 * **Every fault this guards against is silent.** next-intl answers a key it cannot find with the
 * key path itself, so a card reads `destinations.programmesOne` on a live page while `tsc`,
 * ESLint, the build and every other test stay green. It does the same for a message whose
 * placeholder nobody filled — which is how `programmesOne` came to say its own name in the
 * markup, found by this file on the day it was written.
 *
 * It reads the components as **text**, the way `stylesheets.spec.ts` does, because the question
 * is about a relationship between two files and neither the compiler nor a render can see it:
 * `t` is typed as taking any string.
 */

/** Every `.ts`/`.tsx` under `src` that is not a test. */
function sourceFiles(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) return sourceFiles(path);

    return /\.tsx?$/.test(name) && !/\.spec\.tsx?$/.test(name) ? [path] : [];
  });
}

/** `{count}` and `{amount}` out of a message, as a set. */
function placeholdersOf(message: string): Set<string> {
  return new Set([...message.matchAll(/\{(\w+)\}/g)].map((match) => match[1] as string));
}

/** Every key in a catalogue, as `namespace.key`. */
function keysOf(messages: Record<string, unknown>, prefix = ''): string[] {
  return Object.entries(messages).flatMap(([key, value]) =>
    typeof value === 'object' && value !== null
      ? keysOf(value as Record<string, unknown>, `${prefix}${key}.`)
      : [`${prefix}${key}`],
  );
}

/**
 * Every message a component asks for: its namespace, its key, and the names it fills in.
 *
 * A file declares its namespace once — `useTranslations('booking')` — and then calls `t('key')`
 * against it. A handful declare two, in which case the key is looked for in either: naming which
 * call belongs to which would mean parsing scopes, and the thing worth catching is a key that is
 * in **neither**.
 */
function namespacesOf(source: string): string[] {
  return [
    ...new Set(
      [...source.matchAll(/(?:useTranslations|getTranslations)\('([a-zA-Z]+)'\)/g)].map(
        (match) => match[1] as string,
      ),
    ),
  ];
}

function asksOf(source: string): { namespaces: string[]; key: string; values: string[] }[] {
  const namespaces = namespacesOf(source);
  if (namespaces.length === 0) return [];

  // `t('key')` or `t('key', { a: …, b })`. The names only — what is on the right of a colon is
  // an expression and no concern of this file's. Shorthand counts: `{ label }` passes `label`,
  // and reading it as nothing was this guard's own first false alarm.
  return [...source.matchAll(/\bt\('([a-zA-Z0-9]+)'(?:,\s*\{([^}]*)\})?\s*\)/g)].map((match) => ({
    namespaces,
    key: match[1] as string,
    values: (match[2] ?? '')
      .split(',')
      .map((part) => /^\s*(\w+)/.exec(part)?.[1])
      .filter((name): name is string => name !== undefined),
  }));
}

const ASKS = sourceFiles('src').flatMap((file) =>
  asksOf(readFileSync(file, 'utf8')).map((ask) => ({ ...ask, file })),
);

/**
 * Every `` t(`pillar${n}Title`) ``, as the pattern its key must match.
 *
 * The literal pieces either side of each `${…}` are what is certain about the key; a `\w+` stands
 * in for the part that is not.
 */
const BUILT_KEYS = sourceFiles('src')
  .filter((file) => !file.endsWith('messages.spec.ts'))
  .flatMap((file) => {
    const source = readFileSync(file, 'utf8');
    const namespaces = namespacesOf(source);
    if (namespaces.length === 0) return [];

    return [...source.matchAll(/\bt\(`([^`]*\$\{[^`]*)`/g)].map((match) => ({
      file,
      namespaces,
      pattern: new RegExp(`^${(match[1] as string).replace(/\$\{[^}]*\}/g, '\\w+')}$`),
    }));
  });

/** The message a call resolves to in one language, or null when no namespace holds the key. */
function messageFor(language: 'en' | 'ar', ask: { namespaces: string[]; key: string }): string | null {
  for (const namespace of ask.namespaces) {
    const group = MESSAGES[language][namespace] as Record<string, string> | undefined;
    const message = group?.[ask.key];
    if (typeof message === 'string') return message;
  }

  return null;
}

describe('the message catalogues', () => {
  it('hold exactly the same keys in English and Arabic', () => {
    // A key in one and not the other is a page that reads its own key path in one language and
    // a sentence in the other — and nobody who does not read both would ever see it.
    expect(keysOf(MESSAGES.ar).sort()).toEqual(keysOf(MESSAGES.en).sort());
  });

  it('cover both languages this site is written in', () => {
    expect(Object.keys(MESSAGES).sort()).toEqual([...LANGUAGES].sort());
  });

  it.each(LANGUAGES)('say something in %s for every key', (language) => {
    const empty = keysOf(MESSAGES[language]).filter((key) => {
      const [namespace, name] = key.split('.');
      const group = MESSAGES[language][namespace as string] as Record<string, string>;

      return group[name as string]?.trim() === '';
    });

    expect(empty).toEqual([]);
  });

  it.each(LANGUAGES)('TP-39 answer every key a page builds at run time, in %s', (language) => {
    // A key assembled from a variable is invisible to the compiler and to the two tests above,
    // and that is not theoretical: the booking summary built eight of them, six did not exist,
    // and the page printed `booking.adultsMany` where it should have read "2 adults". Those are
    // written out now; what is left is the home page's numbered series — `pillar1Title`,
    // `stat3Label` — where a number in the key is clearer than twenty-one literals.
    //
    // So the pattern is checked instead of the call: `` t(`pillar${n}Title`) `` must find at
    // least one `pillar<something>Title` in its namespace. It cannot know which numbers a page
    // asks for; what it stops is a whole family that nobody has written, and a family written in
    // one language only.
    const unanswered = BUILT_KEYS.filter(
      (built) =>
        !built.namespaces.some((namespace) =>
          Object.keys((MESSAGES[language][namespace] ?? {}) as Record<string, string>).some((key) =>
            built.pattern.test(key),
          ),
        ),
    ).map((built) => `${built.file}: nothing matches ${built.pattern.source}`);

    expect(unanswered).toEqual([]);
  });

  it('finds the run-time keys it is meant to be checking', () => {
    // The home page builds four families; if this ever reads nought, the test above is checking
    // nothing and passing.
    expect(BUILT_KEYS.length).toBeGreaterThan(0);
  });

  it('ask for enough keys to be worth checking', () => {
    // A guard that silently matched nothing would pass for ever. If the regexes above stop
    // finding calls, this is what says so.
    expect(ASKS.length).toBeGreaterThan(100);
  });

  it.each(LANGUAGES)('answer every key the pages ask for, in %s', (language) => {
    const missing = ASKS.filter((ask) => messageFor(language, ask) === null).map(
      (ask) => `${ask.file}: ${ask.namespaces.join('|')}.${ask.key}`,
    );

    expect(missing).toEqual([]);
  });

  it.each(LANGUAGES)('are given every value they need, in %s', (language) => {
    const unfilled = ASKS.flatMap((ask) => {
      const message = messageFor(language, ask);
      if (message === null) return [];

      const needed = [...placeholdersOf(message)].filter((name) => !ask.values.includes(name));

      return needed.length === 0 ? [] : [`${ask.file}: ${ask.key} needs ${needed.join(', ')} — "${message}"`];
    });

    expect(unfilled).toEqual([]);
  });
});
