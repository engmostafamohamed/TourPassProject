import { Injectable } from '@nestjs/common';
import { DomainError, fieldProblem } from '@tourpass/shared';

import { Prisma } from '../../../../generated/prisma/client.js';
import type { PrismaTransaction } from '../../../../platform/database/index.js';
import { PrismaService } from '../../../../platform/database/prisma.service.js';
import { RecordAuditCommand } from '../../../audit/index.js';
import { StoredImagesQuery } from '../../../media/index.js';
import { assertProgrammeEditable, type ProgrammeStatus } from '../../domain/programme.js';
import { versionConflict } from './update-programme.command.js';

/** A photograph on a programme: which asset, and what the editor wrote under it. */
export interface PhotoEntry {
  mediaId: string;
  caption: { en: string; ar: string } | null;
}

/** More than this on one programme is a gallery nobody scrolls to the end of. */
export const MAX_PROGRAMME_PHOTOS = 24;

export interface SavedPhotos {
  version: number;
  photos: number;
}

/**
 * The photographs of a programme and the order they are shown in — `UC-S03`, criterion 2.
 *
 * ## One command for reorder and remove, because they are one form
 *
 * The caller sends the whole list, in order. Reordering is sending the same ids in a different
 * order; removing is sending the list without one. Two commands would mean two routes, two
 * version checks and a window between them in which a page that had removed a photograph and not
 * yet reordered the rest is showing something nobody saved — the same argument
 * `update-programme.command.ts` makes for its cities and `save-itinerary.command.ts` for its days.
 *
 * Adding is the one that is **not** here, because adding is an upload: the bytes have to be
 * checked, resized and stored before there is an id to put in a list (`modules/media`).
 *
 * ## Removing a link does not delete the photograph
 *
 * `media_assets` is shared — a city tile and a place card each point at one — so deleting the
 * asset because one programme stopped using it would blank a page that had nothing to do with
 * this save. What is left behind is an object in the bucket that nothing references, which is
 * what `cleanup-orphans.job.ts` is planned for; a few kilobytes nobody can find is a far smaller
 * problem than a photograph that disappears from somewhere else.
 */
@Injectable()
export class SetProgrammePhotosCommand {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: RecordAuditCommand,
    private readonly storedImages: StoredImagesQuery,
  ) {}

  async run(
    id: string,
    version: number,
    photos: readonly PhotoEntry[],
    actor: { id: string; ip?: string | null },
  ): Promise<SavedPhotos> {
    if (photos.length > MAX_PROGRAMME_PHOTOS) {
      const message = `A programme may show at most ${String(MAX_PROGRAMME_PHOTOS)} photographs.`;
      throw new DomainError('VALIDATION_FAILED', message, {
        ...fieldProblem('photos', 'too_many_photos', message),
      });
    }

    const ids = photos.map((photo) => photo.mediaId);
    const duplicate = ids.find((mediaId, index) => ids.indexOf(mediaId) !== index);

    if (duplicate !== undefined) {
      // `programme_media` is `@@id([programmeId, mediaId])`, so the database would refuse this
      // with a constraint name nobody can act on. Said in words instead, and before the write.
      const message = 'That photograph is already on this programme.';
      throw new DomainError(
        'VALIDATION_FAILED',
        message,
        fieldProblem(`photos.${String(ids.lastIndexOf(duplicate))}.mediaId`, 'duplicate_photo', message),
      );
    }

    return this.prisma.$transaction(async (tx) => {
      const before = await tx.programme.findUnique({
        where: { id },
        select: {
          status: true,
          version: true,
          media: {
            select: { mediaId: true, position: true, caption: true },
            orderBy: { position: 'asc' },
          },
        },
      });

      if (!before) throw new DomainError('NOT_FOUND', 'No programme with that id.');

      assertProgrammeEditable(before.status as ProgrammeStatus);
      await this.assertAssetsExist(tx, ids);

      const saved = await tx.programme.updateMany({
        where: { id, version },
        data: { version: { increment: 1 } },
      });

      if (saved.count === 0) throw versionConflict(version, before.version);

      await tx.programmeMedia.deleteMany({ where: { programmeId: id } });

      if (photos.length > 0) {
        await tx.programmeMedia.createMany({
          data: photos.map((photo, index) => ({
            programmeId: id,
            mediaId: photo.mediaId,
            position: index,
            caption: photo.caption ?? Prisma.DbNull,
          })),
        });
      }

      await this.audit.run(tx, {
        actor: { type: 'staff', id: actor.id },
        action: 'programme.set-photos',
        entity: 'programme',
        entityId: id,
        before: { photos: before.media.map((link) => ({ mediaId: link.mediaId, caption: link.caption })) },
        after: { photos: photos.map((photo) => ({ mediaId: photo.mediaId, caption: photo.caption })) },
        ip: actor.ip ?? null,
      });

      return { version: version + 1, photos: photos.length };
    });
  }
  /**
   * Every id is a photograph we have stored, checked inside the transaction that lists them.
   *
   * **`media_assets` is asked through `modules/media`**, which owns it, rather than read here: the
   * catalogue owns the link and its order, and a second reader of one table is how a rule ends up
   * in two places. The refusal is still this module's, because the field path — `photos.3.mediaId`
   * — is this module's body and not media's (`D51`).
   *
   * Without the check, an unknown id reaches a foreign key and takes the whole save down with a
   * message naming a constraint, after the version has already been bumped.
   *
   * **`VALIDATION_FAILED` and not `NOT_FOUND`**, which the first version of this had wrong and the
   * integration suite caught by disagreeing with `save-itinerary.command.ts` about the same kind of
   * mistake. A 404 is about the thing the route addresses — the programme — and `D55` is why that
   * matters; an id *inside the body* that names nothing is a field the person filled in wrongly,
   * and the editor needs to know which thumbnail to mark. One shape for "which input was wrong"
   * is `D51`, and a 404 carrying a field path was neither.
   */
  private async assertAssetsExist(tx: PrismaTransaction, ids: readonly string[]): Promise<void> {
    const known = await this.storedImages.existing(tx, ids);
    const index = ids.findIndex((mediaId) => !known.has(mediaId));

    if (index === -1) return;

    const message = 'That photograph has not been uploaded.';

    throw new DomainError('VALIDATION_FAILED', message, {
      ...fieldProblem(`photos.${String(index)}.mediaId`, 'unknown_photo', message),
    });
  }
}
