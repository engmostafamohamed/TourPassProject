import { LEVELS, type Level, type Permission, toPermissions } from './levels.js';

/**
 * Every permission the product has.
 *
 * It lives here, beside the error codes, for the same reason they do: a permission code is part
 * of the API contract. A route declares it, the database stores it, an audit row names it, and
 * the admin's role editor reads it. **Add one, never rename or reuse one.**
 *
 * The modules group them, so the person adding an action knows where it goes. The value is the
 * level a role must hold in that section to be allowed the action — `bookings: 2` reaches
 * `bookings.view` and `bookings.edit`, and not `bookings.refund`.
 *
 * Only `iam` has actions so far. Each module adds its block as it is built.
 */
const DECLARATIONS: Readonly<Record<string, Readonly<Record<string, Level>>>> = {
  iam: {
    // Staff accounts and their roles.
    'team.view': LEVELS.view,
    'team.invite': LEVELS.edit,
    'team.disable': LEVELS.edit,
    /** Changing what a role may do is the one action that can grant its holder everything else. */
    'team.roles.edit': LEVELS.full,

    // What the product does, as opposed to what is in it.
    'settings.view': LEVELS.view,
    'settings.edit': LEVELS.full,
  },
};

function build(): readonly Permission[] {
  const byCode = new Map<string, { module: string; permission: Permission }>();

  for (const [module, declaration] of Object.entries(DECLARATIONS)) {
    for (const permission of toPermissions(declaration)) {
      const clash = byCode.get(permission.code);
      if (clash) {
        throw new Error(
          `Two modules claim "${permission.code}": ${clash.module} and ${module}. ` +
            `A permission belongs to exactly one module.`,
        );
      }
      byCode.set(permission.code, { module, permission });
    }
  }

  return [...byCode.values()].map((entry) => entry.permission);
}

/**
 * Built once, at import. A duplicate code or one that names no section stops the process here,
 * rather than at the first request that needed it.
 */
export const PERMISSION_CATALOG: readonly Permission[] = build();

/** Which module owns a code. Used by the seed to fill `Permission.module`. */
export const MODULE_OF: ReadonlyMap<string, string> = new Map(
  Object.entries(DECLARATIONS).flatMap(([module, declaration]) =>
    Object.keys(declaration).map((code) => [code, module] as const),
  ),
);

const BY_CODE: ReadonlyMap<string, Permission> = new Map(
  PERMISSION_CATALOG.map((permission) => [permission.code, permission]),
);

/**
 * The permission a route is asking for.
 *
 * Throws on a code the catalogue does not hold, so a typo in a decorator stops the process at
 * startup instead of becoming an endpoint that quietly lets everyone through.
 */
export function requirePermission(code: string): Permission {
  const permission = BY_CODE.get(code);
  if (!permission) {
    throw new Error(`No permission named "${code}". Declare it in packages/shared access/catalog.`);
  }
  return permission;
}
