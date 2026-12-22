import { readdirSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

import { describe, expect, it } from 'vitest';

import { ALT, CITY_PHOTOS, PLACE_PHOTOS, photoKey, slugOf } from './photos.mts';

const DESIGN = join(dirname(fileURLToPath(import.meta.url)), '..', '..', '..', '..', '..', 'design');

const source = readFileSync(join(DESIGN, 'tour-photos.js'), 'utf8');

/**
 * One `export const NAME = { … };` out of the prototype, as an object.
 *
 * Read rather than imported: `tour-photos.js` is a browser module that reaches for
 * `import.meta.url`, `window.TPData` and `URL.createObjectURL` the moment it loads. The maps are
 * plain object literals, so lifting the text of one and parsing it is both simpler and safe —
 * `JSON.parse` executes nothing.
 */
function mapFromPrototype(name: string): Record<string, string> {
  const match = new RegExp(`export const ${name} = \\{([^}]*)\\};`).exec(source);
  if (!match?.[1]) throw new Error(`${name} is no longer an object literal in tour-photos.js.`);

  const json = match[1]
    .split('\n')
    .map((line) => line.replace(/\/\/.*$/, '').trim())
    .filter((line) => line !== '')
    .join(' ')
    // `key: 'Some file.jpg',` → `"key": "Some file.jpg",`
    .replace(/(\w+):\s*'([^']*)'/g, '"$1": "$2"')
    .replace(/,$/, '');

  return JSON.parse(`{${json}}`) as Record<string, string>;
}

describe('the maps copied out of the prototype', () => {
  it('matches CITY_PHOTOS in design/tour-photos.js', () => {
    expect(CITY_PHOTOS).toEqual(mapFromPrototype('CITY_PHOTOS'));
  });

  it('matches PLACE_PHOTOS in design/tour-photos.js', () => {
    expect(PLACE_PHOTOS).toEqual(mapFromPrototype('PLACE_PHOTOS'));
  });
});

describe('slugOf', () => {
  it.each([
    ['Great Sphinx of Giza - 2.jpg', 'great-sphinx-of-giza-2'],
    // An upper-case extension, which is the one the bundled file does not have.
    ['Coral reef in Ras Muhammad nature park.JPG', 'coral-reef-in-ras-muhammad-nature-park'],
    // Brackets and commas, which collapse into single hyphens and leave none at the end.
    ['Oasis Siwa, Egypt (2007-05-073) (869533410).jpg', 'oasis-siwa-egypt-2007-05-073-869533410'],
    ['Egypt, Alexandria, Bibliotheca Alexandrina.jpg', 'egypt-alexandria-bibliotheca-alexandrina'],
  ])('%s → %s', (file, slug) => {
    expect(slugOf(file)).toBe(slug);
  });

  it('names every file that design/photos actually holds', () => {
    const bundled = new Set(
      readdirSync(join(DESIGN, 'photos'))
        .filter((name) => name.endsWith('.jpg'))
        .map((name) => name.replace(/\.jpg$/, '')),
    );

    const named = [...Object.values(CITY_PHOTOS), ...Object.values(PLACE_PHOTOS)].map(slugOf);

    // Every bundled photograph is reachable from one of the two maps, except the one that
    // belongs to a programme alone — `PROGRAM_PHOTOS` is not this task's (`TP-452`).
    const unreachable = [...bundled].filter((slug) => !named.includes(slug));
    expect(unreachable).toEqual(['sphinx-and-pyramids-of-giza-panorama']);
  });
});

describe('the alt text', () => {
  it('describes every bundled photograph, in both languages', () => {
    const bundled = readdirSync(join(DESIGN, 'photos'))
      .filter((name) => name.endsWith('.jpg'))
      .map((name) => name.replace(/\.jpg$/, ''));

    for (const slug of bundled) {
      expect(ALT[slug]?.en, `${slug} has no English alt text`).toBeTruthy();
      expect(ALT[slug]?.ar, `${slug} has no Arabic alt text`).toBeTruthy();
    }
  });

  it('describes nothing that is not bundled, so a dead entry cannot sit here unnoticed', () => {
    const bundled = new Set(
      readdirSync(join(DESIGN, 'photos'))
        .filter((name) => name.endsWith('.jpg'))
        .map((name) => name.replace(/\.jpg$/, '')),
    );

    expect(Object.keys(ALT).filter((slug) => !bundled.has(slug))).toEqual([]);
  });

  it('leaves the three cities and the one place whose photograph was never bundled', () => {
    // The maps name them; `design/photos/` does not hold them. The seed therefore stores no
    // photograph for Hurghada, Marsa Alam, Bahariya or the place `giftun`, and the pages fall
    // back to the tint they wore before this existed.
    const missing = [...Object.entries(CITY_PHOTOS), ...Object.entries(PLACE_PHOTOS)]
      .filter(([, file]) => ALT[slugOf(file)] === undefined)
      .map(([id]) => id);

    expect(missing.sort()).toEqual(['bahariya', 'giftun', 'hurghada', 'marsa']);
  });
});

describe('photoKey', () => {
  it('puts a catalogue photograph under one prefix, so a bucket listing is readable', () => {
    expect(photoKey('great-sphinx-of-giza-2')).toBe('catalog/photos/great-sphinx-of-giza-2.jpg');
  });
});
