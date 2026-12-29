import { Module } from '@nestjs/common';

import { StorageModule } from '../../platform/storage/index.js';
import { UploadImageCommand } from './application/commands/upload-image.command.js';
import { StoredImagesQuery } from './application/queries/stored-images.query.js';
import { ImageProcessor } from './infrastructure/image-processor.js';

/**
 * Media: the `media_assets` table — every file this product stores, and what it is.
 *
 * The eleventh domain module, and the first thing in the product that accepts a file rather than
 * only putting one there (`TP-452` stored the fifteen bundled photographs from the seed).
 *
 * **It owns the table and nothing else does.** `catalog` owns `programme_media`, the link that
 * says which photograph belongs to which programme in what order, and asks this module through
 * its `index.ts` for the asset itself. Writing `media_assets` from `catalog` would have been two
 * lines shorter and would have left two owners for one table the day the media library
 * (`media.controller.ts`, planned) is built.
 *
 * It is deliberately a **small** module. `docs/structure/structure.txt` plans an upload-link
 * command, a confirm step, an alt-text command, a delete, a library query, a signed-download
 * query and two jobs; what exists is the one command `UC-S03` needs. The reasons the rest is
 * still planned are written where each decision was taken — the presigned-URL arrangement in
 * `domain/upload-policy.ts`, the orphan sweep in `catalog`'s photo command.
 *
 * **There is no `permissions.ts`.** The plan names `media.upload` and `media.delete`, and
 * `media` is not one of the sixteen sections the role grid carries, so `sectionOf` would refuse
 * both at import — the guard that caught an invented `audit.view` in `TP-461`. A photograph added
 * to a programme from the programme editor is `programmes.edit`: it is editing a programme. The
 * media *library* is a different screen and will need a section decision of its own.
 */
@Module({
  imports: [StorageModule],
  providers: [ImageProcessor, StoredImagesQuery, UploadImageCommand],
  exports: [StoredImagesQuery, UploadImageCommand],
})
export class MediaModule {}
