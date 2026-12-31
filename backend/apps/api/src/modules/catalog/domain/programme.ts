/**
 * A programme's status, which of them a save may touch, and which moves are allowed.
 *
 * `TP-55` built the list, the starting status and `assertProgrammeEditable`, and said the table
 * of moves belongs to the stories that *move* a programme. `TP-59` is the first of them, so the
 * table is here now — in the shape `booking.ts` and `payment.ts` have used since `TP-370`: one
 * declared table, one function that throws on anything else.
 */
import { DomainError } from '@tourpass/shared';

/**
 * Declared here rather than imported from the generated Prisma client, which is what every other
 * domain file in this repository does (`booking.ts`, `payment.ts`, `visibility.ts`): the domain
 * has to be testable with no database. `programme.spec.ts` asserts this list **equals** the
 * database enum, so the convenience cannot quietly become a lie — which is precisely how `TP-33`
 * shipped a DTO enum that rejected the commonest programme type there is.
 */
export type ProgrammeStatus = 'draft' | 'scheduled' | 'published' | 'archived';

export const PROGRAMME_STATUSES: readonly ProgrammeStatus[] = ['draft', 'scheduled', 'published', 'archived'];

/**
 * Where a programme starts. Criterion 1 in one line: the new-programme wizard creates a
 * **draft**, never anything else, so a half-written programme cannot reach a public page by
 * being saved.
 */
export const INITIAL_PROGRAMME_STATUS: ProgrammeStatus = 'draft';

/**
 * The statuses a save may change, and the one it may not.
 *
 * `published` and `scheduled` are editable on purpose: a price that is wrong on a live programme
 * has to be fixable, and making the editor withdraw it first would take it off the website to
 * correct a typo. `archived` is the exception — it is withdrawn, its links are dead
 * (`visibility.ts` refuses it by name), and editing it is somebody reaching for a programme that
 * was retired. Bringing one back is `UC-S09`'s decision, with a status change attached, and not
 * a side effect of saving a form.
 */
export const EDITABLE_PROGRAMME_STATUSES: readonly ProgrammeStatus[] = PROGRAMME_STATUSES.filter(
  (status) => status !== 'archived',
);

export const isEditableProgramme = (status: ProgrammeStatus): boolean =>
  EDITABLE_PROGRAMME_STATUSES.includes(status);

/**
 * Refuses a save on an archived programme.
 *
 * `BOOKING_STATE_INVALID` has the right meaning and the wrong noun, so this is its own code:
 * `PROGRAMME_STATE_INVALID` says what it is about, and the message names the one way out, which
 * is restoring the programme rather than retrying the save.
 */
export function assertProgrammeEditable(status: ProgrammeStatus): void {
  if (isEditableProgramme(status)) return;

  throw new DomainError(
    'PROGRAMME_STATE_INVALID',
    'That programme is archived. Restore it before editing it.',
    { status },
  );
}

/**
 * Which status may become which.
 *
 * Declared as a table rather than written as conditions in whichever command needs one, for the
 * reason `TP-370` gives: five rules spread over three commands read as five opinions, and the
 * only part that is hard to get right — what is *not* allowed — stops being visible anywhere.
 *
 * - **`draft`** may be published now or scheduled for later. It may also be archived: a trip that
 *   was planned and then dropped is withdrawn, not deleted, because `ProgrammeRevision` and
 *   `audit_log` both point at it.
 * - **`scheduled`** may be published early, put back to `draft` (which is how a schedule is
 *   cancelled — there is no `unschedule`, it is the same move), or archived.
 * - **`published`** may be scheduled again, which is how a live programme is re-published at a
 *   time, and archived, which takes it off the site. It may **not** go back to `draft`: that is
 *   `UC-S09`'s withdrawal and it has a customer-facing consequence, so it is `archived` and
 *   nothing else.
 * - **`archived`** may be brought back as a `draft` and published from there. It may not go
 *   straight to `published`, because a programme nobody has looked at for a year has to pass the
 *   checklist again before it is on a public page.
 *
 * A move to the status a programme already has is **not** in the table, and is checked for
 * separately: publishing a published programme is a *re-publish* (a new revision, a new audit
 * row) and not an illegal move, while archiving an archived one is somebody pressing a button
 * twice. The commands that care say which they mean.
 */
export const PROGRAMME_MOVES: Readonly<Record<ProgrammeStatus, readonly ProgrammeStatus[]>> = {
  draft: ['scheduled', 'published', 'archived'],
  scheduled: ['draft', 'published', 'archived'],
  published: ['scheduled', 'archived'],
  archived: ['draft'],
};

export const canMoveProgramme = (from: ProgrammeStatus, to: ProgrammeStatus): boolean =>
  PROGRAMME_MOVES[from].includes(to);

/**
 * Refuses a status move the table does not allow.
 *
 * It names **both** statuses, because "that is not allowed" tells somebody looking at a log
 * nothing about which of the four a programme was actually in.
 */
export function assertProgrammeMove(from: ProgrammeStatus, to: ProgrammeStatus): void {
  if (canMoveProgramme(from, to)) return;

  throw new DomainError('PROGRAMME_STATE_INVALID', `A programme cannot go from ${from} to ${to}.`, {
    from,
    to,
  });
}
