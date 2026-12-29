import { z } from 'zod';

import { MAX_PROGRAMME_PHOTOS } from '../../../../modules/catalog/index.js';
import { MAX_STORED_EDGE, MAX_UPLOAD_BYTES } from '../../../../modules/media/index.js';
import { translated } from '../../../../platform/http/index.js';
import { bilingualText, programmeVersion } from './upsert-programme.dto.js';

/**
 * The photographs of a programme — `UC-S03`, criterion 2.
 *
 * Two shapes, because adding and arranging are genuinely two things. **Adding is an upload**: the
 * bytes have to be checked, resized and stored before there is an id to put in a list. Arranging
 * is a list of ids in an order, which is also how a photograph is removed — by sending the list
 * without it.
 */

/**
 * What an uploaded photograph shows, as the upload names it.
 *
 * **It travels in the query string because the body is the file.** A binary body has nowhere to
 * put a field, and the two ways round that are a multipart form — a parser, a field name and a
 * second size limit, for one value — or this. The English half is required for the same reason
 * every control on this site has a label: a photograph with no description is unreadable to
 * anybody using a screen reader, and it is the one thing nothing downstream can supply later.
 *
 * It is on the **asset** and not on the link, which is `TP-452`'s ruling: the Citadel photograph
 * is described once and worn by the city of Cairo and the place `citadel` alike. The caption,
 * which is per programme, is in the save body instead.
 */
export const uploadAltQuerySchema = z
  .object({
    altEn: z
      .string()
      .min(1)
      .max(300)
      .describe('What the photograph shows, in English. Required — this is the accessible text.')
      .meta({ example: 'The hypostyle hall at Karnak, early morning' }),
    altAr: z
      .string()
      .max(300)
      .default('')
      .describe('The same in Arabic. May be empty, and then an Arabic page falls back to the English.'),
  })
  // No `.meta({ id })`: a named object comes back from `jsonSchema` as a `$ref`, and
  // `ApiQueriesFrom` reads the properties off the schema to publish one parameter each. It
  // refuses an id outright rather than publishing an operation with no parameters (`TP-75`).
  .describe('What an uploaded photograph shows.');

export type UploadAltQueryDto = z.infer<typeof uploadAltQuerySchema>;

export const uploadedPhotoResponseSchema = z
  .object({
    mediaId: z.uuid().describe('The stored asset, which is what the list below refers to.'),
    url: z
      .url()
      .describe(
        'Where it is served from. **The whole address**, built from `STORAGE_PUBLIC_URL` and ' +
          'never a bare key, so putting the catalogue behind a CDN is one environment variable.',
      ),
    // `Translated` and not `BilingualText`: this is an answer. Model ids are global to the API
    // and one id cannot mean both, because zod's input and output JSON Schemas for an object
    // genuinely differ (`upsert-programme.dto.ts` explains it).
    alt: translated.describe('What it shows, for a screen reader and for a broken image.'),
    width: z.number().int().describe('Measured on the stored file, so a page can reserve the space.'),
    height: z.number().int().describe('The same.'),
    bytes: z.number().int().describe('How big the stored file is, after the resize.'),
  })
  .describe('A photograph that is now in the bucket. It is not on any programme until it is listed.')
  .meta({ id: 'UploadedPhoto' });

export type UploadedPhotoResponseDto = z.infer<typeof uploadedPhotoResponseSchema>;

export const setProgrammePhotosBodySchema = z
  .object({
    version: programmeVersion,
    photos: z
      .array(
        z.object({
          mediaId: z.uuid().describe('A photograph already uploaded. One that is not is refused.'),
          caption: bilingualText
            .nullable()
            .describe('What to print under it on this programme. Null for none.'),
        }),
      )
      .max(MAX_PROGRAMME_PHOTOS)
      .describe(
        'Every photograph on the programme, in the order it is shown, every time. **The position ' +
          'is the order**, so reordering is sending the same ids differently and removing one is ' +
          'sending the list without it. Removing a photograph here does not delete the file: a ' +
          'city tile or a place card may point at the same one.',
      ),
  })
  .meta({
    id: 'SetProgrammePhotos',
    example: {
      version: 4,
      photos: [
        {
          mediaId: '0193f1c4-6a2b-7000-8000-000000000001',
          caption: { en: 'Karnak at dawn', ar: 'الكرنك عند الفجر' },
        },
      ],
    },
  });

export type SetProgrammePhotosBodyDto = z.infer<typeof setProgrammePhotosBodySchema>;

export const savedPhotosResponseSchema = z
  .object({
    version: z.number().int().describe('The version the row now holds.'),
    photos: z.number().int().describe('How many are on the programme now.'),
  })
  .meta({ id: 'SavedPhotos' });

export type SavedPhotosResponseDto = z.infer<typeof savedPhotosResponseSchema>;

/** Documented on the upload route, because a multipart body has no zod schema to describe it. */
export const UPLOAD_LIMITS = {
  maxBytes: MAX_UPLOAD_BYTES,
  maxMegabytes: Math.round(MAX_UPLOAD_BYTES / (1024 * 1024)),
  maxEdge: MAX_STORED_EDGE,
} as const;
