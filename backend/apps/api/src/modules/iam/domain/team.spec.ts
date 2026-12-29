import type { RoleGrid } from './role-grid.js';
import { describe, expect, it } from 'vitest';

import { countsAsActiveOwner, disableProblem, type StaffFacts, updateProblem } from './team.js';

const owner: StaffFacts = { id: 'o1', roleCode: 'owner', status: 'active' };
const manager: StaffFacts = { id: 'm1', roleCode: 'manager', status: 'active' };
const me = { id: 'me' };

describe('disabling somebody', () => {
  it('lets an ordinary account go', () => {
    expect(disableProblem(me, manager, 2)).toBeNull();
  });

  it('refuses your own account', () => {
    // The prototype refuses it too. Signing yourself out for good, from the screen that does it,
    // is never what somebody meant.
    expect(disableProblem({ id: 'm1' }, manager, 2)).toBe('yourself');
  });

  it('refuses one that is already disabled', () => {
    expect(disableProblem(me, { ...manager, status: 'disabled' }, 2)).toBe('already_disabled');
  });

  it('refuses the last owner, which is the state with no way back', () => {
    expect(disableProblem(me, owner, 1)).toBe('last_owner');
    expect(disableProblem(me, owner, 2)).toBeNull();
  });

  it('reads "yourself" before anything else, so the message is about what you did', () => {
    expect(disableProblem({ id: 'o1' }, owner, 1)).toBe('yourself');
  });
});

/**
 * Two grids: an editor who reaches everything these tests use, and a role that reaches further.
 *
 * `updateProblem` compares the **role being handed out** against the **editor's own**, because
 * the permission is the same one whoever is being changed, and the thing that must not happen is
 * somebody handing out more than they hold (`aclWithin`).
 */
const WIDE: RoleGrid = { team: 3, settings: 3, bookings: 3 };
const NARROW: RoleGrid = { team: 2 };

const changing = (
  actor: { isOwner: boolean; grid?: RoleGrid },
  target: StaffFacts,
  nextRoleCode: string,
  activeOwners: number,
  nextGrid: RoleGrid = {},
) =>
  updateProblem(
    { ...me, isOwner: actor.isOwner, grid: actor.grid ?? WIDE },
    target,
    { roleCode: nextRoleCode, grid: nextGrid },
    activeOwners,
  );

describe('changing somebody', () => {
  it('lets anybody with the permission change an ordinary colleague', () => {
    expect(changing({ isOwner: false }, manager, 'planner', 2)).toBeNull();
  });

  it('refuses a non-owner touching an owner', () => {
    expect(changing({ isOwner: false }, owner, 'owner', 2)).toBe('owner_needs_owner');
  });

  it('lets an owner change another owner', () => {
    expect(changing({ isOwner: true }, owner, 'manager', 2)).toBeNull();
  });

  it('refuses moving the last owner onto another role', () => {
    // The same loss as disabling them, so the same refusal: no role editor, no settings, and
    // nobody left who can let anybody back in.
    expect(changing({ isOwner: true }, owner, 'manager', 1)).toBe('last_owner');
  });

  it('lets the last owner be edited as long as they stay the owner', () => {
    expect(changing({ isOwner: true }, owner, 'owner', 1)).toBeNull();
  });

  it('lets an invited person be corrected before they accept', () => {
    const invited: StaffFacts = { id: 'i1', roleCode: 'planner', status: 'invited' };
    expect(changing({ isOwner: false }, invited, 'finance', 2)).toBeNull();
  });

  it('refuses handing out a role that reaches further than your own', () => {
    // The hole this rule was written for: `team.edit` is level 2, so a manager reaches this
    // endpoint, and without the comparison their own id plus the owner's role id made them an
    // owner in one request.
    expect(changing({ isOwner: false, grid: NARROW }, manager, 'owner', 2, WIDE)).toBe('role_above_your_own');
  });

  it('refuses it just as firmly when the person being promoted is yourself', () => {
    const self: StaffFacts = { id: me.id, roleCode: 'manager', status: 'active' };
    expect(changing({ isOwner: false, grid: NARROW }, self, 'owner', 2, WIDE)).toBe('role_above_your_own');
  });

  it('allows a role that stays inside your own, in every section', () => {
    expect(changing({ isOwner: false, grid: WIDE }, manager, 'planner', 2, NARROW)).toBeNull();
  });

  it('says nothing about the grid when the role is not changing', () => {
    // Somebody already put them on it, so it is not this edit that handed it out — and a name
    // correction must not be refused because the person being corrected outranks the editor.
    const wideHolder: StaffFacts = { id: 'w1', roleCode: 'manager', status: 'active' };
    expect(changing({ isOwner: false, grid: NARROW }, wideHolder, 'manager', 2, WIDE)).toBeNull();
  });
});

describe('who counts as a way back in', () => {
  it('counts an owner who can sign in, and one who only needs unlocking', () => {
    expect(countsAsActiveOwner(owner)).toBe(true);
    expect(countsAsActiveOwner({ ...owner, status: 'locked' })).toBe(true);
  });

  it('counts neither a departed owner nor one who never accepted', () => {
    expect(countsAsActiveOwner({ ...owner, status: 'disabled' })).toBe(false);
    expect(countsAsActiveOwner({ ...owner, status: 'invited' })).toBe(false);
  });

  it('counts nobody who is not an owner', () => {
    expect(countsAsActiveOwner(manager)).toBe(false);
  });
});
