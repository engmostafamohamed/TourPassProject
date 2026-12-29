import {
  LEVELS,
  type Level,
  type LevelName,
  levelName,
  PERMISSION_CATALOG,
  type Permission,
  SECTIONS,
  type Section,
} from '@tourpass/shared';

import type { GrantedLevel } from '../../../platform/auth/index.js';

/**
 * The grid an owner edits, and the rules that stop it being a way of giving yourself everything
 * (`UC-S20` criterion 1, `TP-72`).
 *
 * `D37` decided the direction a grid is *read*: a level ranks the actions in its section, and
 * `levelsOf` rebuilds the grid from the rows a role holds. This file is the other direction —
 * turning an edited grid into the rows to store — plus the rules the prototype enforces around
 * it, which are **read out of `design/tourpass-admin.html` rather than invented**:
 *
 *   - `ACL_ROLES[0]` carries `lock: 1` and threes everywhere: the owner is not editable and holds
 *     everything. Our schema says the same with `Role.system`.
 *   - `ACL_READONLY = { overview: 1, reports: 1 }`: two sections where seeing them is all there
 *     is to do.
 *   - `aclWithin()`: *"nobody gives more than they have"* — every level granted must be one the
 *     editor holds. Without it, `team.roles.edit` is a permission to grant yourself the other
 *     fifteen sections, which is the most valuable thing in the back office.
 *
 * **Not ported:** the prototype also lets one person hold their own levels on top of their role
 * (`custom` / `own`). No column holds that, and access being the role's is the simpler product:
 * somebody who needs different access needs a different role. Adding overrides is a schema change
 * and a decision, not something to improvise here.
 */

/** A grid as it is read and written: a level per section, absent meaning hidden. */
export type RoleGrid = Partial<Record<Section, GrantedLevel>>;

/**
 * Sections with nothing to change, so a role can only be given sight of them.
 *
 * The prototype's `ACL_READONLY`, and a property of the **section** rather than of any role. It
 * is not what enforces the ceiling — the catalogue does that, below — it is the statement that
 * these two are meant to stay that way, and `role-grid.spec.ts` fails if a permission needing
 * more than `view` is ever declared in one of them.
 */
export const READ_ONLY_SECTIONS: readonly Section[] = ['overview', 'reports'];

/** The code of the role that may do everything and may not be edited. */
export const OWNER_ROLE_CODE = 'owner';

/**
 * The levels a section can actually be granted, highest first.
 *
 * **Read from the catalogue, not from a list.** A level only means something if some action in
 * that section needs it, and `D37` makes the grants the truth — so a grid saying `settings: 2`
 * where nothing in settings needs level 2 would store rows adding up to `settings: 1` and read
 * back as 1. Offering a level that cannot survive a round trip is how an editor comes to show
 * something the database does not hold. A section with no permissions at all is not grantable,
 * which today is fourteen of the sixteen: each module brings its own as it lands (`TP-104`).
 */
export function grantableLevels(
  section: Section,
  catalog: readonly Permission[] = PERMISSION_CATALOG,
): GrantedLevel[] {
  const levels = new Set<GrantedLevel>();

  for (const permission of catalog) {
    if (permission.section === section && permission.level !== LEVELS.hidden) {
      levels.add(permission.level as GrantedLevel);
    }
  }

  return [...levels].sort((a, b) => b - a);
}

/** The highest level this section can be granted, or `hidden` when nothing in it is grantable. */
export function capOf(section: Section, catalog: readonly Permission[] = PERMISSION_CATALOG): Level {
  return grantableLevels(section, catalog)[0] ?? LEVELS.hidden;
}

/**
 * What a wanted level comes to once it is stored: the highest grantable level at or below it.
 *
 * This is the function that makes the grid honest. `effectiveLevel` of a grid is what
 * `levelsOf(grantsFor(grid))` gives back, so applying it is idempotent and the editor can show
 * the same number the database will.
 */
export function effectiveLevel(
  section: Section,
  wanted: number,
  catalog: readonly Permission[] = PERMISSION_CATALOG,
): Level {
  return grantableLevels(section, catalog).find((level) => level <= wanted) ?? LEVELS.hidden;
}

/** Every section at everything it can be granted — what the owner holds and nothing may reduce. */
export function ownerGrid(catalog: readonly Permission[] = PERMISSION_CATALOG): RoleGrid {
  const grid: RoleGrid = {};

  for (const section of SECTIONS) {
    const cap = capOf(section, catalog);
    if (cap !== LEVELS.hidden) grid[section] = cap as GrantedLevel;
  }

  return grid;
}

/** Why a grid was refused. One word, so the portal names the field and the page says a sentence. */
export type GridProblem = 'role_is_system' | 'unknown_section' | 'above_section_cap' | 'above_your_own_level';

/**
 * May somebody holding `mine` store this grid against this role?
 *
 * The order matters. A system role is refused before anything is read, because the answer does
 * not depend on what was sent. Then each section is checked against its **own** ceiling, and only
 * then against the editor's: telling a manager "that is above your own level" for a section that
 * is read-only for everybody sends them to ask the owner for something nobody has.
 */
export function gridProblem(
  next: Readonly<Record<string, number>>,
  mine: RoleGrid,
  role: { system: boolean },
  catalog: readonly Permission[] = PERMISSION_CATALOG,
): { problem: GridProblem; section?: string } | null {
  if (role.system) return { problem: 'role_is_system' };

  for (const [section, level] of Object.entries(next)) {
    if (!isKnownSection(section)) return { problem: 'unknown_section', section };
    if (level <= LEVELS.hidden) continue;
    if (level > capOf(section, catalog)) return { problem: 'above_section_cap', section };
    if (level > (mine[section] ?? LEVELS.hidden)) return { problem: 'above_your_own_level', section };
  }

  return null;
}

/**
 * Does `grid` stay inside `mine` — nowhere higher, in any section?
 *
 * This is the prototype's `aclWithin`, and it is the rule behind both halves of "you cannot hand
 * out what you do not hold": editing a role's grid, and **putting somebody on a role**. The
 * second is the one a first draft of `TP-72` missed. `team.edit` is level 2, so a manager could
 * reach `PATCH /staff/:id` — and with nothing comparing the grids, their own id and the owner's
 * role id made them an owner in one request. Nothing in the permission catalogue can express
 * that, because the permission is the same one either way; it is a rule about the two grids.
 */
export function gridWithin(grid: RoleGrid, mine: RoleGrid): { section: Section } | null {
  for (const section of SECTIONS) {
    const wanted = grid[section] ?? LEVELS.hidden;
    if (wanted > (mine[section] ?? LEVELS.hidden)) return { section };
  }

  return null;
}

const SECTION_SET: ReadonlySet<string> = new Set(SECTIONS);

const isKnownSection = (value: string): value is Section => SECTION_SET.has(value);

/** One row of `role_permissions`, as `SetRolePermissionsCommand` writes it. */
export interface Grant {
  permissionCode: string;
  level: LevelName;
}

/**
 * The rows a grid comes to: every permission the grid reaches, each at the level **that
 * permission** needs.
 *
 * Storing the section's level on every row instead would make `levelsOf` right by accident and
 * `allows()` wrong for the first permission anybody adds at a lower level. A section the grid
 * does not mention produces no rows: **hidden is the absence of a grant**, which is what the
 * schema says by having no `hidden` member.
 */
export function grantsFor(
  grid: Readonly<Record<string, number>>,
  catalog: readonly Permission[] = PERMISSION_CATALOG,
): Grant[] {
  return catalog
    .filter((permission) => (grid[permission.section] ?? LEVELS.hidden) >= permission.level)
    .map((permission) => ({ permissionCode: permission.code, level: levelName(permission.level) }));
}

/** A grid read off a request: unknown sections dropped, each level clamped to what it can be. */
export function gridFrom(
  input: Readonly<Record<string, number>>,
  catalog: readonly Permission[] = PERMISSION_CATALOG,
): RoleGrid {
  const grid: RoleGrid = {};

  for (const [section, level] of Object.entries(input)) {
    if (!isKnownSection(section)) continue;
    const effective = effectiveLevel(section, level, catalog);
    if (effective !== LEVELS.hidden) grid[section] = effective as GrantedLevel;
  }

  return grid;
}
