import { Injectable } from '@nestjs/common';
import { DomainError } from '@tourpass/shared';

import { PrismaService } from '../../../../platform/database/prisma.service.js';
import { StorageClient } from '../../../../platform/storage/index.js';
import { imageTypeOf, uploadProblem, uploadRefusal } from '../../domain/upload-policy.js';
import { ImageProcessor } from '../../infrastructure/image-processor.js';

/** What the caller knows about the upload. The mime it claims is deliberately not among them. */
export interface ImageUpload {
  bytes: Uint8Array | null;
  /** Where in the bucket this kind of file lives, such as `catalog/programmes`. No leading slash. */
  folder: string;
  alt: { en: string; ar: string };
  uploadedBy: string;
}

export interface StoredImage {
  id: string;
  url: string;
  alt: { en: string; ar: string };
  width: number;
  height: number;
  bytes: number;
}

/**
 * Storing a photograph: checked, resized, put in the bucket, then written down.
 *
 * ## The order is the point
 *
 * Refused before anything is stored, resized before anything is written, and the row written
 * last. A `media_assets` row whose object is not in the bucket is a photograph that renders as a
 * broken image for ever with nothing saying why; an object with no row is a few kilobytes nobody
 * can find, which `cleanup-orphans.job.ts` is planned to sweep. Of the two, the second is the one
 * to be left with if the process stops in the middle.
 *
 * ## It refuses when no bucket is configured, and that is the opposite of reading
 *
 * Every other optional dependency in this product reports `skipped` and carries on — `SENTRY_DSN`
 * (`D41`), the mail transport (`TP-103`), and **reading** a photograph, which answers a tinted
 * placeholder (`TP-452`). Writing cannot work that way: a save that stored nothing and said it
 * had succeeded is a programme published with a missing picture and an editor who has no reason
 * to look. CI configures no bucket, so this path is exercised as a refusal there.
 *
 * ## The key is random, not the file's name
 *
 * A name is the person's own text — it can collide, it can carry their system's folder layout,
 * and it is the one part of an upload that ends up in a public URL. A uuid says nothing and
 * cannot collide. The extension comes from what the bytes **are**, not from what they were
 * called.
 */
@Injectable()
export class UploadImageCommand {
  constructor(
    private readonly prisma: PrismaService,
    private readonly storage: StorageClient,
    private readonly images: ImageProcessor,
  ) {}

  async run(upload: ImageUpload): Promise<StoredImage> {
    const problem = uploadProblem(upload.bytes);

    if (problem) throw uploadRefusal(problem);

    // `uploadProblem` has already agreed both of these; they are re-read rather than carried so
    // that this method is correct on its own and TypeScript can see that the bytes are there.
    const bytes = upload.bytes ?? new Uint8Array(0);
    const mime = imageTypeOf(bytes);

    if (mime === null) throw uploadRefusal('not_an_image');

    if (!this.storage.configured) {
      throw new DomainError(
        'STORAGE_UNAVAILABLE',
        'Photographs cannot be stored because no bucket is configured.',
      );
    }

    const image = await this.images.process(bytes, mime);

    if (image === null) throw uploadRefusal('unreadable_image');

    const key = `${upload.folder}/${crypto.randomUUID()}.${extensionFor(image.mime)}`;

    await this.storage.put({ key, body: image.bytes, contentType: image.mime });

    const asset = await this.prisma.mediaAsset.create({
      data: {
        storageKey: key,
        mime: image.mime,
        bytes: image.bytes.byteLength,
        width: image.width,
        height: image.height,
        alt: upload.alt,
        // Set by name, not left to the column's default. `media_assets` holds passport scans as
        // well as catalogue photographs, so the default is `private` — correct for the sensitive
        // case and wrong for this one, and a default that happens to be wrong is the kind of
        // thing nothing notices until a card renders a 403.
        visibility: 'public',
        uploadedBy: upload.uploadedBy,
      },
      select: { id: true, width: true, height: true, bytes: true },
    });

    return {
      id: asset.id,
      // The whole address, built from `STORAGE_PUBLIC_URL`, never a bare key (`TP-452`): putting
      // the catalogue behind a CDN stays one environment variable and no row changes.
      url: this.storage.publicUrl(key),
      alt: upload.alt,
      width: asset.width ?? image.width,
      height: asset.height ?? image.height,
      bytes: asset.bytes,
    };
  }
}

function extensionFor(mime: string): string {
  switch (mime) {
    case 'image/png':
      return 'png';
    case 'image/webp':
      return 'webp';
    default:
      return 'jpg';
  }
}
