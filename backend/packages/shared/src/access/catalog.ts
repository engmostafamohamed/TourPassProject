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
 * Each module adds its block as it is built; `iam`, `catalog` and `audit` have actions so far.
 */
const DECLARATIONS: Readonly<Record<string, Readonly<Record<string, Level>>>> = {
  iam: {
    // Staff accounts and their roles.
    'team.view': LEVELS.view,
    'team.invite': LEVELS.edit,
    /**
     * Changing a colleague's name or role, and clearing a lock.
     *
     * Its own code rather than borrowing `team.invite`, which is what the first draft did: the
     * two are the same level today and they are not the same action, and a permission reused for
     * something it does not name is a permission nobody can take away on its own. The three
     * things it covers are one action because they are one form — and the rules that stop a role
     * editing itself, an owner, or the last owner are in the domain, where a level cannot reach.
     */
    'team.edit': LEVELS.edit,
    'team.disable': LEVELS.edit,
    /** Changing what a role may do is the one action that can grant its holder everything else. */
    'team.roles.edit': LEVELS.full,

    // What the product does, as opposed to what is in it.
    'settings.view': LEVELS.view,
    'settings.edit': LEVELS.full,
  },

  catalog: {
    /**
     * What TourPass sells: the programmes, and the cities, places, guides and add-ons they are
     * made of.
     *
     * **The levels are read out of the prototype's own grid, not chosen.** `seed/seed-db.json`
     * gives `programmes: 3` to the owner and the manager, `2` to the planner and the content
     * editor, `1` to the viewer, and nothing at all to finance, support, marketing and the agent
     * manager — which is `UC-S02`'s actor list (*Planner, Content editor, Manager*) exactly. So
     * viewing is `view` and saving is `edit`, and nobody had to decide it.
     *
     * `programmes.publish` arrived with `TP-59`, which is the story with a route to ask for it —
     * a permission no route can ask for is a permission nobody can test (`D37`). Each module adds
     * its block as it is built, and so does each action inside a block.
     */
    'programmes.view': LEVELS.view,
    /**
     * Creating a programme and saving one.
     *
     * One code for both, because they are one form: the new-programme wizard and the editor
     * differ in whether the row exists yet, which is not a different thing to be allowed. What
     * stops a save is not a level — it is the version the editor sent (`UC-S02` criterion 2),
     * which no permission can express.
     */
    'programmes.edit': LEVELS.edit,
    /**
     * Putting a programme on the public website, now or at a time.
     *
     * **`full`, which is narrower than editing on purpose.** In the prototype's grid `programmes: 3`
     * is the owner and the manager alone, while the planner and the content editor hold 2 — and
     * `UC-S06` is written *"As a manager"* where `UC-S02` is *"As a planner, content editor or
     * manager"*. So the people who write a programme are deliberately not the people who decide it
     * goes live, which is the whole point of a draft. Read out of the grid, not chosen.
     *
     * Scheduling is the same code: choosing *when* it goes live is not a smaller decision than
     * choosing *that* it goes live, and a code for each would let somebody schedule what they may
     * not publish.
     */
    'programmes.publish': LEVELS.full,
  },

  audit: {
    /**
     * Reading the log, and there is deliberately nothing else.
     *
     * **It is `settings.audit`, not `audit.view`.** The first draft invented an `audit` section
     * and `sectionOf` refused it at import — the guard doing exactly its job. In the prototype
     * the audit log is a **panel inside the Settings hub**, which `tourpass-admin.html` says in
     * its own words: the hub's section kinds are *"'form' …, 'look', 'ws', 'pl', 'team', 'agset',
     * 'rules', 'wa', 'audit'"*. So the section is one of the sixteen the role grid already
     * carries, and a role that can see the log needs no new column anywhere.
     *
     * `full`, not `view`, because `UC-S23` is Owner-only and `settings: 3` is the Owner alone in
     * `seed-db.json` — the manager holds 2, everybody else holds nothing. The level is read out
     * of the prototype's grid rather than chosen, and it is the right reading on its own terms:
     * the log names who did what, when, and **from which address**, which is more than the
     * settings themselves disclose.
     *
     * There is no `settings.audit.clear` and there never will be: `audit_log` is append-only —
     * the table has `created_at` and no `updated_at`, which says so in the schema — and a
     * permission to change it would make every row in it worth less. Whoever may not be audited
     * may not edit the audit (`TP-461`).
     */
    'settings.audit': LEVELS.full,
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
