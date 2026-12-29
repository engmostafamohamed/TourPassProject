import { isDomainError } from '@tourpass/shared';
import { describe, expect, it } from 'vitest';

import {
  ACCEPTED_IMAGES,
  imageTypeOf,
  MAX_STORED_EDGE,
  MAX_UPLOAD_BYTES,
  storedSize,
  uploadProblem,
  uploadRefusal,
} from './upload-policy.js';

const jpeg = (extra = 0): Uint8Array =>
  new Uint8Array([0xff, 0xd8, 0xff, ...new Array<number>(extra).fill(0)]);
const png = (): Uint8Array => new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00]);
const webp = (): Uint8Array =>
  new Uint8Array([0x52, 0x49, 0x46, 0x46, 0x24, 0x00, 0x00, 0x00, 0x57, 0x45, 0x42, 0x50]);

describe('TP-56 what a file really is', () => {
  it('TP-56 reads the type out of the bytes', () => {
    expect(imageTypeOf(jpeg())).toBe('image/jpeg');
    expect(imageTypeOf(png())).toBe('image/png');
    expect(imageTypeOf(webp())).toBe('image/webp');
  });

  it('TP-56 refuses a RIFF file that is not a WebP', () => {
    // The four bytes at offset 8 are the whole difference between a WebP and a WAV: without that
    // check an audio file would be stored as a photograph.
    const wav = new Uint8Array([0x52, 0x49, 0x46, 0x46, 0x24, 0x00, 0x00, 0x00, 0x57, 0x41, 0x56, 0x45]);

    expect(imageTypeOf(wav)).toBeNull();
  });

  it('TP-56 refuses an SVG, which is a document and can carry script', () => {
    const svg = new TextEncoder().encode('<svg xmlns="http://www.w3.org/2000/svg"><script/></svg>');

    expect(imageTypeOf(svg)).toBeNull();
    expect(ACCEPTED_IMAGES.map((image) => image.mime)).not.toContain('image/svg+xml');
  });

  it('TP-56 refuses a file that only claims to be an image', () => {
    // The name and the Content-Type are claims; this is what the bytes say.
    expect(imageTypeOf(new TextEncoder().encode('GIF89a'))).toBeNull();
    expect(imageTypeOf(new TextEncoder().encode('not a picture at all'))).toBeNull();
  });

  it('TP-56 does not read past the end of a very short file', () => {
    expect(imageTypeOf(new Uint8Array([0xff, 0xd8]))).toBeNull();
    expect(imageTypeOf(new Uint8Array([0x52, 0x49, 0x46, 0x46]))).toBeNull();
  });
});

describe('TP-56 whether an upload may be stored', () => {
  it('TP-56 accepts a photograph', () => {
    expect(uploadProblem(jpeg())).toBeNull();
  });

  it('TP-56 refuses nothing at all', () => {
    expect(uploadProblem(null)).toBe('no_file');
    expect(uploadProblem(new Uint8Array(0))).toBe('no_file');
  });

  it('TP-56 refuses a file past the cap, measured on the bytes it received', () => {
    // Never on a Content-Length header, which is a claim like any other.
    expect(uploadProblem(jpeg(MAX_UPLOAD_BYTES))).toBe('too_large');
  });

  it('TP-56 checks the size before the type, so a huge file is not parsed', () => {
    const huge = new Uint8Array(MAX_UPLOAD_BYTES + 1);

    expect(uploadProblem(huge)).toBe('too_large');
  });

  it('TP-56 refuses anything that is not one of the three', () => {
    expect(uploadProblem(new TextEncoder().encode('%PDF-1.7'))).toBe('not_an_image');
  });

  it('TP-56 names the control the message belongs beside', () => {
    const error = uploadRefusal('not_an_image');

    expect(isDomainError(error)).toBe(true);
    expect(error.code).toBe('VALIDATION_FAILED');
    expect(error.details).toMatchObject({ fields: [{ path: 'file', reason: 'not_an_image' }] });
  });
});

describe('TP-56 the size a photograph is stored at', () => {
  it('TP-56 shrinks a phone photograph to the longest edge, keeping its shape', () => {
    expect(storedSize({ width: 4032, height: 3024 })).toEqual({ width: 1000, height: 750 });
  });

  it('TP-56 shrinks a portrait by its height', () => {
    expect(storedSize({ width: 3024, height: 4032 })).toEqual({ width: 750, height: 1000 });
  });

  it('TP-56 leaves a photograph that already fits exactly as it is', () => {
    // Enlarging is bigger to download, no clearer to look at, and tells whoever replaces it later
    // that the catalogue holds a thousand-pixel picture when it does not.
    expect(storedSize({ width: 400, height: 300 })).toEqual({ width: 400, height: 300 });
    expect(storedSize({ width: MAX_STORED_EDGE, height: 500 })).toEqual({
      width: MAX_STORED_EDGE,
      height: 500,
    });
  });

  it('TP-56 never rounds an edge down to nothing', () => {
    expect(storedSize({ width: 20_000, height: 3 })).toEqual({ width: 1000, height: 1 });
  });
});
