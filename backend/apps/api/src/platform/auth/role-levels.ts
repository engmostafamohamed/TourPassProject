import { isSection, LEVELS, type Level, type LevelName, type Section } from '@tourpass/shared';

/**
 * A level a role actually holds: 1 view, 2 edit, 3 full.
 *
 * `Level` includes 0 — "hidden" — which a grant can never be: a role is granted a permission or
 * it is not, and "hidden" is the **absence** of a key in the grid below. Saying so in the type
 * is what lets the admin's own contract promise three values instead of four (`TP-54`).
 */
export type GrantedLevel = Exclude<Level, (typeof LEVELS)['hidden']>;

/**
 * What a role may reach, rebuilt from the permissions it was granted.
 *
 * A role holds one row per permission, and the row carries the level that permission needs. The
 * highest level granted inside a section is the level the role holds there — which is the number
 * the prototype's nine-by-sixteen grid showed in the first place (`D37`). A role with
 * `bookings.view` and `bookings.edit` holds `bookings: 2`.
 *
 * **One copy on purpose.** Two things read this grid: `SessionService`, so the permission guard
 * has a number to compare, and `iam`'s `MeQuery`, so the dashboard can draw a menu with nothing
 * in it the person may not open (`UC-S01` criterion 3). Writing the reduction twice is how a
 * guard and a menu come to disagree about what somebody may see — the fault this repository has
 * now recorded seven times — so it lives here, in the platform both of them already import.
 */
const LEVEL_BY_NAME: Readonly<Record<LevelName, GrantedLevel>> = {
  view: LEVELS.view,
  edit: LEVELS.edit,
  full: LEVELS.full,
};

/** One grant, as both callers select it from `role_permissions`. */
export interface RoleGrant {
  permissionCode: string;
  level: LevelName;
}

/**
 * The grid. A section the role cannot reach at all is **absent**, not zero: "hidden" is the
 * absence of a level, and a `0` in the map would compare as a level somebody holds.
 */
export function levelsOf(grants: readonly RoleGrant[]): Partial<Record<Section, GrantedLevel>> {
  const levels: Partial<Record<Section, GrantedLevel>> = {};

  for (const grant of grants) {
    // A permission code is `<section>.<action>` and `isSection` is what decides whether the
    // first half is one of the sixteen. A code from an older build that names a section this
    // one does not have is ignored rather than crashing a sign-in.
    const section = grant.permissionCode.split('.')[0] ?? '';
    if (!isSection(section)) continue;

    const level = LEVEL_BY_NAME[grant.level];
    if ((levels[section] ?? 0) < level) levels[section] = level;
  }

  return levels;
}
