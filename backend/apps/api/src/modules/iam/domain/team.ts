import { DomainError } from '@tourpass/shared';

import { gridWithin, OWNER_ROLE_CODE, type RoleGrid } from './role-grid.js';
import type { StaffStatusName } from './lockout.js';

/**
 * What may be done to a colleague's account (`UC-S20`, `TP-72`).
 *
 * Three rules, and every one of them is a way the back office can be locked out of itself or
 * taken over. They are read out of the prototype's own editor:
 *
 *   - `canRemove: !isNew && !!m && !owner && m.id !== me.staff` — the owner is not removable and
 *     you cannot act on yourself.
 *   - `statusSw: ... owner || m.id === me.staff ? () => {} : ...` — the same two, for suspending.
 *   - `(old.role === 'owner' && !this.aclMe().owner)` — only an owner edits an owner.
 *
 * The fourth is ours, and it is the one with no way back: **the last owner cannot be disabled or
 * moved off the owner role.** The prototype cannot reach that state because its owner is a
 * constant; ours is a row, and an admin with no owner is a product nobody can administer — no
 * role editor, no settings, and nobody who can let anybody back in.
 */

/** Why an action on a staff account was refused. */
export type StaffActionProblem =
  'yourself' | 'owner_needs_owner' | 'role_above_your_own' | 'last_owner' | 'already_disabled';

/** The little of a staff row these rules read. */
export interface StaffFacts {
  id: string;
  roleCode: string;
  status: StaffStatusName;
}

const isOwner = (staff: { roleCode: string }): boolean => staff.roleCode === OWNER_ROLE_CODE;

/**
 * May this person disable that one?
 *
 * `activeOwners` is how many owners can currently sign in, counted by the caller inside the same
 * transaction — the check and the write have to see the same number, or two requests each
 * disabling a different one of the last two owners both pass.
 */
export function disableProblem(
  actor: { id: string },
  target: StaffFacts,
  activeOwners: number,
): StaffActionProblem | null {
  if (target.id === actor.id) return 'yourself';
  if (target.status === 'disabled') return 'already_disabled';
  if (isOwner(target) && activeOwners <= 1) return 'last_owner';
  return null;
}

/**
 * May this person change that one's name or role?
 *
 * Moving the last owner onto another role is the same loss as disabling them, so it is the same
 * refusal. Editing your own row is allowed — somebody correcting the spelling of their own name
 * is not an escalation — and an invited person can still be corrected before they accept, which
 * is the cheapest moment to fix a role chosen in a hurry.
 *
 * **`role_above_your_own` is the rule that makes this route safe to hold at level 2**, and a
 * first draft of it did not exist. `team.edit` is `edit`, so a manager reaches this endpoint;
 * with nothing comparing the two grids, their own id and the owner's role id made them an owner
 * in one request — and their own row is allowed precisely because correcting a name is not an
 * escalation. Putting somebody on a role you do not yourself hold is, whoever that somebody is,
 * and it is the same `aclWithin` the role editor enforces.
 */
export function updateProblem(
  actor: { id: string; isOwner: boolean; grid: RoleGrid },
  target: StaffFacts,
  next: { roleCode: string; grid: RoleGrid },
  activeOwners: number,
): StaffActionProblem | null {
  if (isOwner(target) && !actor.isOwner) return 'owner_needs_owner';
  if (next.roleCode !== target.roleCode && gridWithin(next.grid, actor.grid) !== null) {
    return 'role_above_your_own';
  }
  if (isOwner(target) && next.roleCode !== OWNER_ROLE_CODE && activeOwners <= 1) return 'last_owner';
  return null;
}

/** Whether a status still counts towards "somebody can get in and run this place". */
export const countsAsActiveOwner = (staff: StaffFacts): boolean =>
  isOwner(staff) && (staff.status === 'active' || staff.status === 'locked');

/**
 * One refusal per rule, each saying what can be done about it.
 *
 * `FORBIDDEN` for the owner rule and `VALIDATION_FAILED` for the rest, and the difference is
 * real: *"only an owner can change an owner"* is about who is asking, and the other three are
 * about what was asked. The `switch` has **no `default`**, so a fifth problem fails to compile
 * rather than reaching a caller as an unexplained error — `D51`'s device.
 */
export function staffActionRefusal(problem: StaffActionProblem): DomainError {
  switch (problem) {
    case 'yourself':
      return new DomainError('VALIDATION_FAILED', 'You cannot do that to your own account.');
    case 'owner_needs_owner':
      return new DomainError('FORBIDDEN', 'Only an owner can change an owner.');
    case 'role_above_your_own':
      return new DomainError('FORBIDDEN', 'That role reaches further than your own.');
    case 'last_owner':
      return new DomainError(
        'VALIDATION_FAILED',
        'This is the last owner. Make somebody else an owner first.',
      );
    case 'already_disabled':
      return new DomainError('VALIDATION_FAILED', 'That account is already disabled.');
  }
}
