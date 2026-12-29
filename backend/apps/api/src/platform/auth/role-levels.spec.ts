import { SECTIONS } from '@tourpass/shared';
import { describe, expect, it } from 'vitest';

import { levelsOf } from './role-levels.js';

describe('a role reduced to the grid', () => {
  it('reads a level from the permission that needed it', () => {
    expect(levelsOf([{ permissionCode: 'bookings.view', level: 'view' }])).toEqual({ bookings: 1 });
  });

  it('keeps the highest level granted inside a section', () => {
    // `D37`'s whole point: the grid an owner edits is rebuilt from the named actions a role was
    // granted, so a role with both reads as `edit` and not as two separate facts.
    const levels = levelsOf([
      { permissionCode: 'bookings.view', level: 'view' },
      { permissionCode: 'bookings.edit', level: 'edit' },
    ]);

    expect(levels).toEqual({ bookings: 2 });
  });

  it('does not let a later lower grant pull a section back down', () => {
    const levels = levelsOf([
      { permissionCode: 'bookings.refund', level: 'full' },
      { permissionCode: 'bookings.view', level: 'view' },
    ]);

    expect(levels).toEqual({ bookings: 3 });
  });

  it('leaves a section the role cannot reach out of the grid entirely', () => {
    // Absent, never 0. A `0` would compare as a level somebody holds, and the admin's menu is
    // drawn from the presence of a key.
    const levels = levelsOf([{ permissionCode: 'bookings.view', level: 'view' }]);

    expect(Object.keys(levels)).toEqual(['bookings']);
    expect(levels.payments).toBeUndefined();
  });

  it('answers an empty grid for a role granted nothing', () => {
    expect(levelsOf([])).toEqual({});
  });

  it('ignores a code naming a section this build does not have', () => {
    // A permission row written by an older build outlives the code that wrote it. Crashing a
    // sign-in over one would make a deploy that removed a section unable to sign anybody in.
    expect(levelsOf([{ permissionCode: 'wormholes.open', level: 'full' }])).toEqual({});
  });

  it('ignores a code with no section at all', () => {
    expect(levelsOf([{ permissionCode: 'nonsense', level: 'full' }])).toEqual({});
  });

  it('reads every one of the sixteen sections', () => {
    // The guard compares against this map for whichever section a route names, so a section the
    // reduction silently dropped would be a section nobody could ever be granted.
    const levels = levelsOf(
      SECTIONS.map((section) => ({ permissionCode: `${section}.view`, level: 'view' })),
    );

    expect(Object.keys(levels).sort()).toEqual([...SECTIONS].sort());
  });
});
