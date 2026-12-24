import { z } from 'zod';

import { translatedOrNull } from '../../../platform/http/index.js';

/**
 * A photograph, as every page gets one.
 *
 * **The API sends the whole address and never a bare key.** Where the bytes are served from is
 * one environment variable (`STORAGE_PUBLIC_URL`), so putting the catalogue behind a CDN is a
 * redeploy of the API and nothing else; a page that joined a base URL to a key would have to be
 * rebuilt to follow the bucket, and the three dashboards and the website would each need their
 * own copy of the rule.
 *
 * `width` and `height` are the real dimensions of the file, measured when it was stored, so a
 * page can reserve the space before the bytes arrive and nothing on it jumps.
 */
export const photo = z
  .object({
    url: z.url().describe('The whole address of the file, built by the API from its configuration.'),
    alt: translatedOrNull.describe(
      'What the photograph shows, for somebody who cannot see it. Null when nobody has written it.',
    ),
    width: z.int().nullable().describe('The stored width in pixels, measured from the file.'),
    height: z.int().nullable().describe('The stored height in pixels.'),
  })
  .meta({
    id: 'Photo',
    example: {
      url: 'https://cdn.tourpass.com/catalog/photos/great-sphinx-of-giza-2.jpg',
      alt: { en: 'The Great Sphinx of Giza', ar: 'أبو الهول بالجيزة' },
      width: 1000,
      height: 746,
    },
  });

/** Most things that can have a photograph do not have one yet. */
export const photoOrNull = photo.nullable();
