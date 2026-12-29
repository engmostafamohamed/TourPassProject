import { AuthControllerWhoAmIResponse } from '@tourpass/api-client/admin/zod';
import type { StaffLevels } from '@tourpass/api-client/admin/models';

/**
 * Which sections of the back office this person's menu shows — `UC-S01` criterion 3.
 *
 * **The server decides, and this only draws it.** `GET /auth/me` answers a map of the sections
 * the role reaches and the level it reaches each at, reduced from the permissions it was granted
 * (`D37`). A menu built from the role's *name* would be a second opinion about access, and the
 * first thing to go stale when `TP-72` edits a role.
 *
 * Hiding a section is a courtesy and never the control: every route behind it checks its own
 * permission on the server, so a staff member who types an address they may not open is refused
 * there whatever this function returned.
 */

/**
 * The sixteen sections, **from the contract** rather than from a list kept here.
 *
 * `@tourpass/shared` on this side has no access module — sections, levels and permissions are
 * backend vocabulary — so the only honest source is the document the server publishes. The
 * generated zod schema is what makes it readable at run time as well as at compile time, which is
 * what `MENU_ORDER` below needs to be checked against.
 */
export const ALL_SECTIONS = Object.keys(
  AuthControllerWhoAmIResponse.shape.levels.shape,
) as readonly Section[];

/** One of the sixteen. Derived, so a section added on the server arrives here by regeneration. */
export type Section = keyof StaffLevels;

/** One entry in the menu: the section, and the address it opens. */
export interface MenuItem {
  section: Section;
  path: string;
}

/**
 * The order the prototype's own admin lists them in, which is the order staff already know.
 *
 * Read out of `NAV` in `design/tourpass-admin.html`, flattened: Operate, then Content, Money,
 * Engage, Growth, People and System. Three of its entries are not sections of ours — `aichats`
 * is `v1.3.0`, `loyalty` is `v1.5.0` — and three of its names are: `places` is our `content`,
 * and `visitors` and `campaigns` are both our `marketing`.
 *
 * Not the contract's own order, which is alphabetical: that puts Agents above Overview, and
 * nobody opens the back office to look at agents first. So this really is a second list, and
 * `admin-menu.spec.ts` is what keeps it holding the same sixteen.
 */
export const MENU_ORDER = [
  // Operate
  'overview',
  'bookings',
  'programmes',
  'deals',
  'customers',
  // Content
  'content',
  // Money
  'payments',
  'invoices',
  'reports',
  // Engage
  'reviews',
  'messages',
  'broadcasts',
  // Growth
  'marketing',
  // People
  'agents',
  'team',
  // System
  'settings',
] as const satisfies readonly Section[];

/**
 * The sections to draw, in order.
 *
 * A section the role cannot reach is **absent** from `levels`, not zero — hidden is the absence
 * of a level, and a `0` would read as a level somebody holds (`role-levels.ts` on the server).
 */
export function menuFor(levels: StaffLevels): MenuItem[] {
  return MENU_ORDER.filter((section) => (levels[section] ?? 0) > 0).map((section) => ({
    section,
    path: sectionPath(section),
  }));
}

/**
 * Where a section's own page lives.
 *
 * **The menu decides the address space**, so this is the one place that says what a section's
 * path is — and every page inside a section builds its own from it. `TP-72` found the cost of
 * guessing: a page written at `/staff` for the `team` section was linked to by nothing, because
 * the menu had always pointed at `/team`.
 *
 * Only `overview` and `settings` have a page behind them today; the rest arrive as `TP-55`
 * onward build them, and a menu that linked nowhere would be worse than one that linked to a
 * page saying the section is not built.
 */
export const sectionPath = (section: Section): string => (section === 'overview' ? '/' : `/${section}`);
