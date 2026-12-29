import { LEVELS, PERMISSION_CATALOG, type Permission, SECTIONS, type Section } from '@tourpass/shared';
import { describe, expect, it } from 'vitest';

import { levelsOf } from '../../../platform/auth/index.js';
import {
  capOf,
  effectiveLevel,
  grantableLevels,
  grantsFor,
  gridFrom,
  gridProblem,
  OWNER_ROLE_CODE,
  ownerGrid,
  READ_ONLY_SECTIONS,
  type RoleGrid,
} from './role-grid.js';

/** A catalogue of our own, so these tests say what they test instead of tracking what exists. */
const CATALOG: readonly Permission[] = [
  { code: 'bookings.view', section: 'bookings', level: LEVELS.view },
  { code: 'bookings.edit', section: 'bookings', level: LEVELS.edit },
  { code: 'bookings.refund', section: 'bookings', level: LEVELS.full },
  { code: 'overview.view', section: 'overview', level: LEVELS.view },
  { code: 'team.view', section: 'team', level: LEVELS.view },
  { code: 'team.roles.edit', section: 'team', level: LEVELS.full },
];

const EDITABLE: RoleGrid = { bookings: LEVELS.full, overview: LEVELS.view, team: LEVELS.full };
const ROLE = { system: false };

describe('what a section can be granted', () => {
  it('offers only the levels some action in it actually needs', () => {
    // `team` has an action at 1 and one at 3 and nothing at 2, so 2 is not on offer: a grid
    // storing it would read back as 1, and an editor showing a number the database will not
    // hold is the fault this whole file exists to prevent.
    expect(grantableLevels('team', CATALOG)).toEqual([LEVELS.full, LEVELS.view]);
    expect(grantableLevels('bookings', CATALOG)).toEqual([LEVELS.full, LEVELS.edit, LEVELS.view]);
  });

  it('offers nothing at all in a section no module has claimed yet', () => {
    expect(grantableLevels('invoices', CATALOG)).toEqual([]);
    expect(capOf('invoices', CATALOG)).toBe(LEVELS.hidden);
  });

  it('rounds a wanted level down to the nearest one that exists', () => {
    expect(effectiveLevel('team', LEVELS.edit, CATALOG)).toBe(LEVELS.view);
    expect(effectiveLevel('bookings', LEVELS.edit, CATALOG)).toBe(LEVELS.edit);
    expect(effectiveLevel('overview', LEVELS.full, CATALOG)).toBe(LEVELS.view);
    expect(effectiveLevel('invoices', LEVELS.full, CATALOG)).toBe(LEVELS.hidden);
  });

  it('gives the owner every section at everything it can be granted', () => {
    expect(ownerGrid(CATALOG)).toEqual({
      bookings: LEVELS.full,
      overview: LEVELS.view,
      team: LEVELS.full,
    });
  });
});

describe('a grid and the rows it comes to', () => {
  it('stores the level each permission needs, not the section level', () => {
    // `bookings: 2` reaches view and edit and not the refund. Storing "2" on all three rows
    // would make `levelsOf` right by accident and `allows()` wrong for the refund.
    expect(grantsFor({ bookings: LEVELS.edit }, CATALOG)).toEqual([
      { permissionCode: 'bookings.view', level: 'view' },
      { permissionCode: 'bookings.edit', level: 'edit' },
    ]);
  });

  it('writes no row for a section the grid does not mention', () => {
    expect(grantsFor({ overview: LEVELS.view }, CATALOG)).toEqual([
      { permissionCode: 'overview.view', level: 'view' },
    ]);
  });

  it('reads back exactly what was stored, for every grid a section can hold', () => {
    // The round trip, which is the property `D37` rests on: the grid is rebuilt from the grants,
    // so what the editor shows next time has to be what it saved.
    for (const section of SECTIONS) {
      for (const wanted of [LEVELS.view, LEVELS.edit, LEVELS.full]) {
        const grid = gridFrom({ [section]: wanted }, CATALOG);
        expect(levelsOf(grantsFor(grid, CATALOG))).toEqual(grid);
      }
    }
  });

  it('clamps a level the section cannot hold rather than refusing it', () => {
    expect(gridFrom({ overview: LEVELS.full, invoices: LEVELS.full }, CATALOG)).toEqual({
      overview: LEVELS.view,
    });
  });

  it('drops hidden, because hidden is the absence of a grant', () => {
    expect(gridFrom({ bookings: LEVELS.hidden }, CATALOG)).toEqual({});
    expect(grantsFor({ bookings: LEVELS.hidden }, CATALOG)).toEqual([]);
  });

  it('ignores a section this build does not have', () => {
    expect(gridFrom({ warehouse: LEVELS.full }, CATALOG)).toEqual({});
  });
});

describe('who may store a grid', () => {
  it('refuses a system role before it reads anything', () => {
    expect(gridProblem({ bookings: LEVELS.view }, EDITABLE, { system: true }, CATALOG)).toEqual({
      problem: 'role_is_system',
    });
  });

  it('refuses a level above what the section itself allows', () => {
    expect(gridProblem({ overview: LEVELS.edit }, EDITABLE, ROLE, CATALOG)).toEqual({
      problem: 'above_section_cap',
      section: 'overview',
    });
  });

  it("refuses a level above the editor's own, which is the escalation that matters", () => {
    // Without this, `team.roles.edit` is a permission to grant yourself the other fifteen
    // sections. The prototype calls it `aclWithin`: nobody gives more than they have.
    const mine: RoleGrid = { bookings: LEVELS.edit, team: LEVELS.full };

    expect(gridProblem({ bookings: LEVELS.full }, mine, ROLE, CATALOG)).toEqual({
      problem: 'above_your_own_level',
      section: 'bookings',
    });
    expect(gridProblem({ bookings: LEVELS.edit }, mine, ROLE, CATALOG)).toBeNull();
  });

  it('checks the section ceiling before the editor, so the message is actionable', () => {
    // An owner holds everything, so the only thing left to refuse here is the section's own
    // ceiling — and a manager told "above your own level" about a read-only section would go
    // asking the owner for something nobody has.
    expect(gridProblem({ overview: LEVELS.full }, ownerGrid(CATALOG), ROLE, CATALOG)).toEqual({
      problem: 'above_section_cap',
      section: 'overview',
    });
  });

  it('names the unknown section rather than quietly dropping it', () => {
    expect(gridProblem({ warehouse: LEVELS.view }, EDITABLE, ROLE, CATALOG)).toEqual({
      problem: 'unknown_section',
      section: 'warehouse',
    });
  });

  it('lets a section be taken away even by somebody who does not hold it', () => {
    // Hidden is not a grant, so setting one to 0 gives nobody anything.
    expect(gridProblem({ bookings: LEVELS.hidden }, {}, ROLE, CATALOG)).toBeNull();
  });
});

describe('the rules against the catalogue this build actually has', () => {
  it('declares nothing above view in a section with nothing to change', () => {
    // `READ_ONLY_SECTIONS` is the statement that these two stay that way. If a module ever
    // declares `reports.edit`, this fails rather than the ceiling silently rising.
    for (const section of READ_ONLY_SECTIONS) {
      expect(capOf(section)).toBeLessThanOrEqual(LEVELS.view);
    }
  });

  it('names a role code the seed really carries', () => {
    expect(OWNER_ROLE_CODE).toBe('owner');
  });

  it('round-trips the real catalogue too', () => {
    const grid = ownerGrid();
    expect(levelsOf(grantsFor(grid))).toEqual(grid);
    expect(Object.keys(grid).length).toBeGreaterThan(0);
  });

  it('only ever names one of the sixteen sections', () => {
    const sections: readonly Section[] = SECTIONS;
    for (const permission of PERMISSION_CATALOG) {
      expect(sections).toContain(permission.section);
    }
  });
});
