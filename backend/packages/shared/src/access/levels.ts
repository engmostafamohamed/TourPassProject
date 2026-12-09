/**
 * How a staff role is granted access, and how a route asks for it.
 *
 * Two vocabularies meet here, and D37 is the decision that joins them:
 *
 *   The business thinks in **sections and levels**. Nine roles, sixteen sections, four levels.
 *   That is the grid an owner edits, and it is how the prototype has always worked.
 *
 *   The API thinks in **named actions**. A route declares `bookings.refund`, because a name
 *   survives a grid being redrawn and says in the code what it protects.
 *
 * A level ranks the actions in its section. `bookings.view` needs 1, `bookings.edit` needs 2,
 * `bookings.refund` needs 3 — so a role holding `bookings: 2` may do the first two and not the
 * third, and nobody has to keep a list of codes per role.
 */

/** 0 Hidden, 1 View, 2 Edit, 3 Full. The prototype's four, unchanged. */
export const LEVELS = { hidden: 0, view: 1, edit: 2, full: 3 } as const;

export type Level = (typeof LEVELS)[keyof typeof LEVELS];

/**
 * The sixteen sections of the admin, as the prototype names them. A section is a part of the
 * product an owner grants access to as a whole, not a table and not a module.
 */
export const SECTIONS = [
  'agents',
  'bookings',
  'broadcasts',
  'content',
  'customers',
  'deals',
  'invoices',
  'marketing',
  'messages',
  'overview',
  'payments',
  'programmes',
  'reports',
  'reviews',
  'settings',
  'team',
] as const;

export type Section = (typeof SECTIONS)[number];

const SECTION_SET: ReadonlySet<string> = new Set(SECTIONS);

export const isSection = (value: string): value is Section => SECTION_SET.has(value);

/**
 * What a module declares: each of its actions, and the level that action needs.
 *
 * A code is `<section>.<action>` (INFRASTRUCTURE.md §6.5). The section half is not repeated in
 * the value — it is read back out of the code, so the two can never disagree.
 */
export type PermissionDeclaration = Readonly<Record<string, Level>>;

/** One permission, as the catalogue holds it and as the database stores it. */
export interface Permission {
  /** `bookings.refund`. Part of the API contract: never renamed, never reused. */
  readonly code: string;
  readonly section: Section;
  /** The lowest level a role must hold in that section to be allowed this action. */
  readonly level: Level;
}

/** The section half of a code, checked against the sixteen. */
export function sectionOf(code: string): Section {
  const section = code.split('.')[0] ?? '';
  if (!isSection(section)) {
    throw new Error(
      `"${code}" does not start with one of the sixteen sections. ` +
        `A permission code is <section>.<action>.`,
    );
  }
  return section;
}

/**
 * Turns a module's declaration into permissions, failing on a code that names no section.
 *
 * It fails at startup rather than at the first request, because a route guarding itself with a
 * code nobody granted is a route nobody can reach — and that is worth finding on the way up.
 */
export function toPermissions(declaration: PermissionDeclaration): Permission[] {
  return Object.entries(declaration).map(([code, level]) => ({
    code,
    section: sectionOf(code),
    level,
  }));
}

/**
 * The three levels a permission can need, by name.
 *
 * The database stores the name, not the number: `edit` survives a reader with no key to hand,
 * and a row that says `2` does not. `hidden` is absent on purpose — it is the lack of a grant,
 * so there is no row to store.
 */
export const LEVEL_NAMES = { 1: 'view', 2: 'edit', 3: 'full' } as const;

export type LevelName = (typeof LEVEL_NAMES)[keyof typeof LEVEL_NAMES];

/** The name for a level a permission needs. A permission needing 0 would be no permission. */
export function levelName(level: Level): LevelName {
  const name = LEVEL_NAMES[level as keyof typeof LEVEL_NAMES];
  if (!name) throw new Error(`A permission cannot need level ${level}: only 1, 2 and 3 exist.`);
  return name;
}

/** May a role holding these section levels do this? */
export const allows = (levels: Readonly<Partial<Record<Section, Level>>>, permission: Permission): boolean =>
  (levels[permission.section] ?? LEVELS.hidden) >= permission.level;
