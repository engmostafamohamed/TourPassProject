import { isDomainError } from '@tourpass/shared';
import { describe, expect, it } from 'vitest';

import type { PrismaService } from '../../../../platform/database/prisma.service.js';
import type { RecordAuditCommand } from '../../../audit/index.js';
import { SetRolePermissionsCommand } from './set-role-permissions.command.js';

/**
 * That the grid is **replaced**, and that the audit row carries both sides of it (`TP-72`).
 *
 * `domain/role-grid.spec.ts` owns which grids are refused and what a level means. What belongs
 * here is that the old grants are deleted rather than merged into — the one behaviour that makes
 * "take this away" expressible — and that the editor's own grid is read inside the transaction
 * the change is made in.
 */
interface Calls {
  deleted: number;
  created: { permissionCode: string; level: string }[];
  audit: { before?: unknown; after?: unknown; action: string }[];
}

function commandOver(options: {
  role: { system: boolean; permissions: { permissionCode: string; level: string }[] } | null;
  mine: { permissionCode: string; level: string }[];
}): { command: SetRolePermissionsCommand; calls: Calls } {
  const calls: Calls = { deleted: 0, created: [], audit: [] };

  const tx = {
    role: {
      findUnique: () =>
        Promise.resolve(
          options.role === null
            ? null
            : {
                id: 'role-1',
                code: 'manager',
                system: options.role.system,
                permissions: options.role.permissions,
              },
        ),
    },
    staff: {
      findUniqueOrThrow: () => Promise.resolve({ role: { permissions: options.mine } }),
    },
    rolePermission: {
      deleteMany: () => {
        calls.deleted += 1;
        return Promise.resolve({ count: 0 });
      },
      createMany: (args: { data: { permissionCode: string; level: string }[] }) => {
        calls.created.push(...args.data);
        return Promise.resolve({ count: args.data.length });
      },
    },
  };

  const prisma = {
    $transaction: (work: (client: typeof tx) => Promise<unknown>) => work(tx),
  } as unknown as PrismaService;

  const audit = {
    run: (_tx: unknown, entry: { action: string; before?: unknown; after?: unknown }) => {
      calls.audit.push(entry);
      return Promise.resolve();
    },
  } as unknown as RecordAuditCommand;

  return { command: new SetRolePermissionsCommand(prisma, audit), calls };
}

/** An owner: everything, at the highest level each section allows. */
const owner = [
  { permissionCode: 'team.view', level: 'view' },
  { permissionCode: 'team.edit', level: 'edit' },
  { permissionCode: 'team.invite', level: 'edit' },
  { permissionCode: 'team.disable', level: 'edit' },
  { permissionCode: 'team.roles.edit', level: 'full' },
  { permissionCode: 'settings.view', level: 'view' },
  { permissionCode: 'settings.edit', level: 'full' },
  { permissionCode: 'settings.audit', level: 'full' },
];

const actor = { id: 'owner-1', ip: null };

describe('SetRolePermissionsCommand', () => {
  it('replaces the grants rather than adding to them', async () => {
    const { command, calls } = commandOver({
      role: { system: false, permissions: [{ permissionCode: 'settings.view', level: 'view' }] },
      mine: owner,
    });

    await command.run('role-1', { team: 1 }, actor);

    expect(calls.deleted).toBe(1);
    // Only `team` is left: the settings grant it held is gone, which is what "a section left out
    // is hidden" has to mean for the editor to be able to take anything away.
    expect(calls.created).toEqual([{ roleId: 'role-1', permissionCode: 'team.view', level: 'view' }]);
  });

  it('records the grid before and after, which is what UC-S23 reads', async () => {
    const { command, calls } = commandOver({
      role: { system: false, permissions: [{ permissionCode: 'settings.view', level: 'view' }] },
      mine: owner,
    });

    await command.run('role-1', { team: 3 }, actor);

    expect(calls.audit).toHaveLength(1);
    expect(calls.audit[0]?.action).toBe('role.permissions');
    expect(calls.audit[0]?.before).toEqual({ code: 'manager', levels: { settings: 1 } });
    expect(calls.audit[0]?.after).toEqual({ code: 'manager', levels: { team: 3 } });
  });

  it('stores the level the section can actually be granted, not the one asked for', async () => {
    const { command, calls } = commandOver({ role: { system: false, permissions: [] }, mine: owner });

    // `settings` has `settings.view` at 1 and `settings.edit` at 3, and nothing at 2. Asking for
    // 2 stores 1: a grid holding a level no action needs would read back as something else the
    // next time the editor opened it.
    await command.run('role-1', { settings: 2 }, actor);

    expect(calls.created).toEqual([{ roleId: 'role-1', permissionCode: 'settings.view', level: 'view' }]);
    expect(calls.audit[0]?.after).toEqual({ code: 'manager', levels: { settings: 1 } });
  });

  it('refuses a built-in role and writes nothing', async () => {
    const { command, calls } = commandOver({
      role: { system: true, permissions: [] },
      mine: owner,
    });

    await expect(command.run('role-1', { team: 1 }, actor)).rejects.toSatisfy((error: unknown) =>
      isDomainError(error),
    );
    expect(calls.deleted).toBe(0);
    expect(calls.created).toHaveLength(0);
  });

  it('refuses a level above the editor\u2019s own', async () => {
    const { command, calls } = commandOver({
      role: { system: false, permissions: [] },
      // A manager: edit on the team, which does not reach `team.roles.edit`.
      mine: [
        { permissionCode: 'team.view', level: 'view' },
        { permissionCode: 'team.edit', level: 'edit' },
      ],
    });

    await expect(command.run('role-1', { team: 3 }, actor)).rejects.toSatisfy(
      (error: unknown) => isDomainError(error) && error.code === 'FORBIDDEN',
    );
    expect(calls.created).toHaveLength(0);
  });

  it('is a 404 for a role nobody holds', async () => {
    const { command } = commandOver({ role: null, mine: owner });

    await expect(command.run('role-1', {}, actor)).rejects.toSatisfy(
      (error: unknown) => isDomainError(error) && error.code === 'NOT_FOUND',
    );
  });
});
