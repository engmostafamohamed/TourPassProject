import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

import { describe, expect, it } from 'vitest';

import { CONTENT_COPY } from './content-copy.mts';
import { CONTENT_PAGES, LEGAL_PAGES } from '../modules/cms/domain/page.ts';

const DESIGN = join(dirname(fileURLToPath(import.meta.url)), '..', '..', '..', '..', '..', 'design');

/**
 * The copy is still the prototype's.
 *
 * `tour-strings.js` cannot be imported — it is a browser module — and the admin will edit the
 * rows rather than the file, so the words have to live here. That makes them a second copy, and
 * the repository has learnt eleven times what a second copy costs. This is the same guard
 * `photos.mts` and `schedule-defaults.spec.ts` carry: read the prototype as text and fail when
 * a string is no longer in it.
 *
 * It reads the source rather than evaluating it, so nothing from `design/` ever runs.
 */
const strings = readFileSync(join(DESIGN, 'tour-strings.js'), 'utf8');

/** How the prototype would have written this string inside a single-quoted literal. */
function asLiteral(value: string): string {
  return value.replace(/\\/gu, '\\\\').replace(/'/gu, "\\'");
}

describe('the content pages say what the prototype says', () => {
  it('carries a pair of languages for every key, and no duplicate key', () => {
    const keys = CONTENT_COPY.map(([key]) => key);

    expect(new Set(keys).size).toBe(keys.length);
    for (const [key, en, ar] of CONTENT_COPY) {
      expect(en.trim(), key).not.toBe('');
      expect(ar.trim(), key).not.toBe('');
    }
  });

  it.each(CONTENT_COPY)('%s is still in tour-strings.js, in both languages', (_key, en, ar) => {
    expect(strings).toContain(asLiteral(en));
    expect(strings).toContain(asLiteral(ar));
  });

  it('writes nothing for a page whose words are not ours to write', () => {
    for (const slug of LEGAL_PAGES) {
      const mine = CONTENT_COPY.filter(([key]) => key.startsWith(`${slug}.`));

      // A placeholder privacy policy reads as a real one to anybody who finds it.
      expect(mine, slug).toEqual([]);
    }
  });

  it('names a page that exists for every key it carries', () => {
    const slugs = new Set(Object.keys(CONTENT_PAGES));

    for (const [key] of CONTENT_COPY) {
      expect(slugs.has(key.split('.')[0] ?? ''), key).toBe(true);
    }
  });

  it('gives each page with copy its intro, which every template draws first', () => {
    const withCopy = new Set(CONTENT_COPY.map(([key]) => key.split('.')[0]));

    for (const slug of withCopy) {
      expect(
        CONTENT_COPY.some(([key]) => key === `${slug}.kicker`),
        slug,
      ).toBe(true);
      expect(
        CONTENT_COPY.some(([key]) => key === `${slug}.title`),
        slug,
      ).toBe(true);
    }
  });
});
