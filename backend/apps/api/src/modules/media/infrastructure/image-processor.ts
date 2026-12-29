/**
 * Turning what somebody uploaded into what the catalogue stores — `UC-S03`, criterion 2.
 *
 * `sharp`, which `D29` has named for *"several sizes plus WebP"* since the stack was chosen and
 * which nothing had ever installed. One size is produced, not several, because `media_assets`
 * has one `width` and one `height`: a second size needs a migration and a `srcset`, and neither
 * has been asked for (`upload-policy.ts` says the same from the other end).
 *
 * Three things happen besides the resize, and each of them is the reason this is not simply a
 * `put` of the bytes that arrived.
 *
 * - **The orientation is applied, not carried.** A phone writes a portrait photograph as a
 *   landscape one plus an EXIF tag saying to turn it; a browser honours that tag and `sharp`'s
 *   own resize does not, so without `.rotate()` half the photographs in the catalogue come out
 *   on their side and the stored width and height are the wrong way round.
 * - **The metadata is dropped.** `sharp` keeps none by default, and that is wanted here: a
 *   photograph off a phone carries the GPS coordinates it was taken at, the device, and often a
 *   name. These files are served **publicly** from our own domain, so every one of those would be
 *   published with it (Law 151 of 2020).
 * - **The file is re-encoded.** What is stored is a file this process produced, not a file a
 *   stranger handed us with an image's first few bytes in front of it.
 *
 * The format is kept rather than converted. WebP would be smaller, but `D29`'s own cell pairs it
 * with several sizes and a `<picture>` element, which is the refinement this is deliberately not
 * half-building; a JPEG that stays a JPEG needs nothing downstream to change.
 */
import { Injectable } from '@nestjs/common';
import sharp from 'sharp';

import { MAX_STORED_EDGE } from '../domain/upload-policy.js';

export interface ProcessedImage {
  bytes: Uint8Array;
  mime: string;
  width: number;
  height: number;
}

@Injectable()
export class ImageProcessor {
  /**
   * The photograph as it will be stored, or `null` when the bytes cannot be read as one.
   *
   * `null` rather than a throw, because "this file is damaged" is something to tell the person
   * who chose it and not an error to report: `upload-policy.ts` has already agreed the first
   * bytes look like a JPEG, so what is left is a truncated or corrupt file, which is an ordinary
   * thing to happen to an upload.
   */
  async process(bytes: Uint8Array, mime: string): Promise<ProcessedImage | null> {
    try {
      const image = sharp(bytes, { failOn: 'error' }).rotate();
      const { width, height } = await image.metadata();

      if (!width || !height) return null;

      // `withoutEnlargement` is what makes a small photograph come back untouched rather than
      // blown up to the ceiling; `fit: 'inside'` keeps its shape.
      const resized = image.resize({
        width: MAX_STORED_EDGE,
        height: MAX_STORED_EDGE,
        fit: 'inside',
        withoutEnlargement: true,
      });
      const output = await encodeAs(resized, mime).toBuffer({ resolveWithObject: true });

      return {
        bytes: new Uint8Array(output.data),
        mime,
        // Measured on the result, never computed from the input. `storedSize` says what the
        // arithmetic should come to and `sharp` says what it did come to, and the column has to
        // hold the second: a page reserves space from these two numbers, and a wrong one is a
        // visible jump.
        width: output.info.width,
        height: output.info.height,
      };
    } catch {
      return null;
    }
  }
}

/**
 * The encoder for the type the file actually is.
 *
 * Quality 82 on the lossy formats: the point on the curve where a photograph of a temple at a
 * thousand pixels is indistinguishable from the original and about a fifth of the size. `mozjpeg`
 * because `sharp` ships it and it is smaller again at the same quality.
 */
function encodeAs(image: sharp.Sharp, mime: string): sharp.Sharp {
  switch (mime) {
    case 'image/png':
      return image.png({ compressionLevel: 9 });
    case 'image/webp':
      return image.webp({ quality: 82 });
    default:
      return image.jpeg({ quality: 82, mozjpeg: true });
  }
}
