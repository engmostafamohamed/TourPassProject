import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

import { describe, expect, it } from 'vitest';

import { jpegSize } from './jpeg-size.mts';

const PHOTOS = join(
  dirname(fileURLToPath(import.meta.url)),
  '..',
  '..',
  '..',
  '..',
  '..',
  'design',
  'photos',
);

const read = (name: string): Uint8Array => readFileSync(join(PHOTOS, name));

describe('reading a JPEG size', () => {
  it.each([
    // Measured from the prototype's own files. Portrait and landscape both, because height and
    // width sit next to each other in the segment and swapping them is the easy mistake.
    ['cairo-citadel-and-mosque-of-muhammad-ali.jpg', 1000, 1335],
    ['abu-simbel-temple-may-30-2007.jpg', 1000, 1100],
    ['great-sphinx-of-giza-2.jpg', 1000, 746],
    ['blue-whole-dahab.jpg', 1000, 576],
  ])('%s is %i x %i', (name, width, height) => {
    expect(jpegSize(read(name))).toEqual({ width, height });
  });

  it('reads the small copy as smaller, so the two are not being confused', () => {
    expect(jpegSize(read(join('s', 'great-sphinx-of-giza-2.jpg'))).width).toBeLessThan(
      jpegSize(read('great-sphinx-of-giza-2.jpg')).width,
    );
  });

  it('refuses something that is not a JPEG rather than returning nonsense', () => {
    expect(() => jpegSize(new Uint8Array([0x89, 0x50, 0x4e, 0x47]))).toThrow(/FFD8/);
  });

  it('refuses a JPEG with no frame in it', () => {
    // A signature and one comment segment, then nothing.
    expect(() => jpegSize(new Uint8Array([0xff, 0xd8, 0xff, 0xfe, 0x00, 0x08, 1, 2, 3, 4, 5, 6]))).toThrow(
      /no start-of-frame/,
    );
  });
});
