import { Injectable } from '@nestjs/common';

import type { PrismaTransaction } from '../../../../platform/database/index.js';

/**
 * Which of these stored images exist.
 *
 * **It exists so that `media_assets` has one reader and one owner.** `catalog` is what lists a
 * photograph on a programme, and the check that an id is a real asset has to happen *inside* the
 * transaction that writes the link — otherwise two staff members could list a photograph one of
 * them is deleting. Doing the `findMany` in `catalog` would have been three lines and would have
 * made this the second module that reads the table, which is the one thing this repository's
 * module rule is for.
 *
 * It takes the caller's transaction for the same reason `RecordAuditCommand` does: the answer is
 * only worth having if it is true at the moment the row is written, and a query on its own
 * connection answers about a moment that has already passed.
 *
 * It answers **what exists** and never **what is wrong**. The caller knows the field the ids came
 * from — `photos.3.mediaId` on a programme save — and a refusal written here would have to guess
 * at it (`D51`).
 */
@Injectable()
export class StoredImagesQuery {
  async existing(db: PrismaTransaction, ids: readonly string[]): Promise<Set<string>> {
    if (ids.length === 0) return new Set();

    const rows = await db.mediaAsset.findMany({
      where: { id: { in: [...ids] } },
      select: { id: true },
    });

    return new Set(rows.map((row) => row.id));
  }
}
