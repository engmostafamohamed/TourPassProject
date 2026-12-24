import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

import { translatedOf } from '@tourpass/shared';

/**
 * One reader for a `jsonb { en, ar }` column, and nobody writes a second (`TP-49`).
 *
 * **There were four.** `translatedOf` is in `@tourpass/shared` and its comment names the three
 * defects it exists to prevent — `TP-33`'s empty city names, `TP-440`'s dropped place fields and
 * `TP-43`'s four thrown-away add-on extras, every one of them *a type that lied about the data, so
 * the compiler could not help*. Two modules imported it. Three catalogue queries each carried their
 * own private `translated`, and **they had already drifted**: `list-programme-addons` read
 * `text?.en ?? ''`, which lets a number through typed as a string, while the other two checked
 * `typeof`. A fifth copy was about to be written for the trip page, which is what found it.
 *
 * The guard is the one this repository uses for a rule outside the type system — read the source
 * as text and assert what is not in it (`field-problem-shape.spec.ts`, `photos.spec.mts`,
 * `schedule-defaults.spec.ts`). **What it does not catch**, said plainly: a copy under another name.
 * It stops the regression that happened, and it is not a type checker.
 */

const SRC = join(process.cwd(), 'src');

function sourceFiles(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) return entry.name === 'generated' ? [] : sourceFiles(path);

    return entry.name.endsWith('.ts') && !entry.name.endsWith('.spec.ts') ? [path] : [];
  });
}

describe('TP-49 reading a translated column', () => {
  const files = sourceFiles(SRC).map((path) => ({
    path: path.slice(SRC.length + 1).replace(/\\/g, '/'),
    text: readFileSync(path, 'utf8'),
  }));

  it('TP-49 reads the whole source tree, so a pass here means something', () => {
    expect(files.length).toBeGreaterThan(200);
  });

  it('TP-49 nothing declares its own reader for one', () => {
    const own = files.filter((file) => /function\s+translated\w*\s*\(/.test(file.text));

    expect(own.map((file) => file.path)).toEqual([]);
  });

  it('TP-49 every file that reads one imports the shared reader', () => {
    const readers = files.filter((file) => /\btranslatedOf\(/.test(file.text));
    const missing = readers.filter((file) => !/from '@tourpass\/shared'/.test(file.text));

    expect(readers.length).toBeGreaterThan(3);
    expect(missing.map((file) => file.path)).toEqual([]);
  });

  it('TP-49 fills in a key the column does not have, rather than printing `undefined`', () => {
    // The behaviour the three local copies were supposed to have and one of them did not: an
    // absent or non-string value becomes an empty string, which renders an empty line. The word
    // `undefined` in a customer's inbox is what this prevents.
    expect(translatedOf({ en: 'Cairo' })).toEqual({ en: 'Cairo', ar: '' });
    expect(translatedOf({ en: 4, ar: 'القاهرة' })).toEqual({ en: '', ar: 'القاهرة' });
    expect(translatedOf(null)).toEqual({ en: '', ar: '' });
  });
});
