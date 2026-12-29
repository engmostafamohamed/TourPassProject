import { isDomainError } from '@tourpass/shared';
import { describe, expect, it } from 'vitest';

import type { PrismaService } from '../../../../platform/database/prisma.service.js';
import { MeQuery } from './me.query.js';

type Grant = { permissionCode: string; level: 'view' | 'edit' | 'full' };

function queryOver(row: { grants: Grant[]; lastLoginAt?: Date | null } | null): MeQuery {
  const prisma = {
    staff: {
      findUnique: () =>
        Promise.resolve(
          row === null
            ? null
            : {
                id: 'staff-1',
                name: 'Omar Hassan',
                email: 'omar@tourpass.test',
                twoFactorOn: true,
                lastLoginAt: row.lastLoginAt ?? null,
                role: {
                  code: 'manager',
                  name: { en: 'Manager', ar: 'مدير' },
                  permissions: row.grants,
                },
              },
        ),
    },
  } as unknown as PrismaService;

  return new MeQuery(prisma);
}

describe('TP-54 who is signed in', () => {
  it('answers the account with the grid its role reaches', async () => {
    // Criterion 3 is drawn from this map, and the server is what decides it: a dashboard that
    // worked its menu out from the role's *name* would be a second opinion about access.
    const profile = await queryOver({
      grants: [
        { permissionCode: 'bookings.view', level: 'view' },
        { permissionCode: 'bookings.edit', level: 'edit' },
        { permissionCode: 'programmes.view', level: 'view' },
      ],
    }).run('staff-1');

    expect(profile.roleCode).toBe('manager');
    expect(profile.levels).toEqual({ bookings: 2, programmes: 1 });
  });

  it('carries the role\u2019s own name in both languages, not only its code', async () => {
    // `roles.name` is a translated column, so the name is data: a role an owner creates in
    // `TP-72` arrives with its own name and needs no entry in the dashboard's catalogue.
    const profile = await queryOver({ grants: [] }).run('staff-1');

    expect(profile.roleName).toEqual({ en: 'Manager', ar: 'مدير' });
  });

  it('leaves out a section the role cannot reach, rather than reporting it as zero', async () => {
    const profile = await queryOver({ grants: [{ permissionCode: 'bookings.view', level: 'view' }] }).run(
      'staff-1',
    );

    expect(Object.keys(profile.levels)).toEqual(['bookings']);
  });

  it('answers an empty grid for a role granted nothing, and not an error', async () => {
    // A role with no permissions is a real state — `viewer` with everything hidden — and the
    // dashboard should draw an empty menu rather than refuse to load.
    const profile = await queryOver({ grants: [] }).run('staff-1');

    expect(profile.levels).toEqual({});
  });

  it('carries the previous sign-in, and null for a first one', async () => {
    const seen = new Date('2026-12-28T09:12:00.000Z');

    expect((await queryOver({ grants: [], lastLoginAt: seen }).run('staff-1')).lastLoginAt).toEqual(seen);
    expect((await queryOver({ grants: [] }).run('staff-1')).lastLoginAt).toBeNull();
  });

  it('refuses an account that has gone, rather than answering an empty one', async () => {
    // Reachable when `TP-72` removes somebody between the session being read and this query.
    try {
      await queryOver(null).run('staff-1');
    } catch (error) {
      expect(isDomainError(error) && error.code).toBe('NOT_FOUND');
      return;
    }
    throw new Error('It answered for an account that does not exist.');
  });
});
