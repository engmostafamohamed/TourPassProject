import { DomainError } from '@tourpass/shared';

/** What a `version` column guards, named in the sentence whoever lost the race reads. */
export type VersionedRow = 'programme' | 'departure';

/**
 * Somebody saved first.
 *
 * It carries **both** versions, so the page can say how far behind the form is rather than only
 * that it is behind — one save ago is a glance at what changed, six is a reload (`D65`).
 *
 * It lives in `platform/database` rather than in the module that first needed it, because
 * optimistic locking is a property of a row with a `version` column and `departures` is the
 * second table to have one. The subject is named by the caller: "this programme" and "this
 * departure" send the reader to different screens.
 */
export const versionConflict = (row: VersionedRow, sent: number, current: number): DomainError =>
  new DomainError('VERSION_CONFLICT', `Somebody else saved this ${row} while you were editing it.`, {
    sentVersion: sent,
    currentVersion: current,
  });
