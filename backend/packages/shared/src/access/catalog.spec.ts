import { describe, expect, it } from 'vitest';

import { MODULE_OF, PERMISSION_CATALOG, requirePermission } from './catalog.js';
import { isSection, LEVELS } from './levels.js';

/**
 * `TP-461`: the catalogue's own guards.
 *
 * It had none — `TP-104` built it with every check written as a throw at **import time**, which
 * is the right place for them (a route guarding itself with a code nobody granted is a route
 * nobody can reach, and that is worth finding on the way up) but means the only thing that ever
 * exercised them was the process starting. This file asks the questions directly, and the audit
 * permission is what made them worth asking: the first draft of it invented a seventeenth
 * section and the import refused it, two minutes before it would have reached a migration.
 */
describe('PERMISSION_CATALOG', () => {
  it('names a real section in every code', () => {
    for (const permission of PERMISSION_CATALOG) {
      expect(isSection(permission.section), permission.code).toBe(true);
      expect(permission.code.startsWith(`${permission.section}.`), permission.code).toBe(true);
    }
  });

  it('holds each code once', () => {
    const codes = PERMISSION_CATALOG.map((permission) => permission.code);

    expect(new Set(codes).size).toBe(codes.length);
  });

  it('gives every code an owning module, for Permission.module in the seed', () => {
    for (const permission of PERMISSION_CATALOG) {
      expect(MODULE_OF.get(permission.code), permission.code).toBeTypeOf('string');
    }
  });

  it('refuses a code nobody declared, so a typo in a decorator stops the process', () => {
    expect(() => requirePermission('bookings.teleport')).toThrow(/No permission named/u);
  });
});

describe('the audit log is read-only, for ever', () => {
  const audit = PERMISSION_CATALOG.filter((permission) => MODULE_OF.get(permission.code) === 'audit');

  // `audit_log` is append-only: the table has `created_at` and no `updated_at`, which says so in
  // the schema. A permission to change it would make every row in it worth less — whoever may not
  // be audited may not edit the audit. This fails the day somebody adds one.
  it('declares exactly one action, and it is reading', () => {
    expect(audit.map((permission) => permission.code)).toEqual(['settings.audit']);
  });

  it('belongs to the settings section, as the prototype puts it', () => {
    // The hub's own comment in `tourpass-admin.html` lists its section kinds and 'audit' is one
    // of them, so this is read out of the prototype rather than chosen.
    expect(audit[0]?.section).toBe('settings');
  });

  it('needs the level only the owner holds', () => {
    // `settings: 3` is the owner alone in `seed-db.json`; the manager holds 2. `UC-S23` is
    // Owner-only, so the grid and the use case agree without anything being invented.
    expect(audit[0]?.level).toBe(LEVELS.full);
  });
});
