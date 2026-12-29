/**
 * A programme's status, and which of them a save may touch.
 *
 * **The transition table is deliberately not here yet.** `structure.txt` plans this file as
 * `draft → scheduled → published → archived`, and that whole machine belongs to `TP-59`
 * (publish or schedule), `TP-61` (restore an earlier version) and `UC-S09` (archive) — the
 * stories that *move* a programme. `TP-55` creates one and edits it, which changes no status at
 * all, so writing the table now would be a table with no caller deciding how three later stories
 * work. `TP-370` built exactly that for bookings as its own task; this is not that task, and the
 * half that is needed here is small and has a caller today.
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
