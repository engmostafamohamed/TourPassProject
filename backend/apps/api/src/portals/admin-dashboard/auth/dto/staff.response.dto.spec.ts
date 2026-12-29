import { SECTIONS } from '@tourpass/shared';
import { describe, expect, it } from 'vitest';

import { staffBody, staffResponseSchema } from './staff.response.dto.js';

/**
 * `TP-54`. The shape the admin menu is drawn from.
 *
 * `levels` is written as an object with a property per section rather than as a record, because
 * OpenAPI 3.0 cannot describe a map's keys at all — so these tests are what keeps that object and
 * `SECTIONS` the same sixteen. Without them, a seventeenth section would be published as a model
 * that silently has no room for it.
 */

const profile = {
  id: '019396aa-0000-7000-8000-000000000001',
  name: 'Omar Hassan',
  email: 'omar@tourpass.test',
  roleCode: 'manager',
  roleName: { en: 'Manager', ar: 'مدير' },
  levels: { bookings: 2, programmes: 1 } as Record<string, 1 | 2 | 3>,
  twoFactorOn: true,
  lastLoginAt: new Date('2026-12-28T09:12:00.000Z'),
};

describe('TP-54 the staff response', () => {
  it('has a property for every section and no others', () => {
    expect(Object.keys(staffResponseSchema.shape.levels.shape).sort()).toEqual([...SECTIONS].sort());
  });

  it('accepts a grid with only the sections a role reaches', () => {
    const parsed = staffResponseSchema.parse(staffBody(profile));

    expect(parsed.levels).toEqual({ bookings: 2, programmes: 1 });
  });

  it('refuses a level outside 1, 2 and 3', () => {
    // 0 is hidden, and hidden is the absence of a key. A zero in the map would read as a level.
    expect(() =>
      staffResponseSchema.parse(staffBody({ ...profile, levels: { bookings: 0 as 1 } })),
    ).toThrow();
  });

  it('turns the date into JSON and leaves a first sign-in null', () => {
    expect(staffBody(profile).lastLoginAt).toBe('2026-12-28T09:12:00.000Z');
    expect(staffBody({ ...profile, lastLoginAt: null }).lastLoginAt).toBeNull();
  });
});
