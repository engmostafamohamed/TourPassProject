import { describe, expect, it } from 'vitest';

import { sectionPath } from '@/portals/admin/core/layout';

import { NEW_PROGRAMME_PATH, PROGRAMME_PATH, programmePathFor, PROGRAMMES_PATH } from './paths';

/**
 * `TP-55`. The catalogue is at the address the menu points at.
 *
 * **`menuFor` builds every entry as `/<section>`**, so a page for the `programmes` section has to
 * be at `/programmes` or the menu row lands on the catch-all. `TP-54` guessed `/staff` for a page
 * the menu calls `/team` and `TP-72` had to rename the whole feature; this is that lesson as one
 * assertion.
 */

describe('the programme screens’ addresses', () => {
  it('puts the catalogue where the menu points', () => {
    expect(PROGRAMMES_PATH).toBe(sectionPath('programmes'));
  });

  it('puts the wizard and the editor under it', () => {
    expect(NEW_PROGRAMME_PATH).toBe(`${PROGRAMMES_PATH}/new`);
    expect(PROGRAMME_PATH).toBe(`${PROGRAMMES_PATH}/:id`);
  });

  it('builds one programme’s address from its id', () => {
    expect(programmePathFor('6a0b1c2d-0000-7000-8000-000000000000')).toBe(
      '/programmes/6a0b1c2d-0000-7000-8000-000000000000',
    );
  });

  /** The literal has to be declared first, or `new` is read as an id and refused as a uuid. */
  it('keeps the wizard’s address out of the editor’s pattern', () => {
    expect(NEW_PROGRAMME_PATH).not.toBe(programmePathFor('new'.padEnd(36, 'x')));
    expect(programmePathFor('new')).toBe(NEW_PROGRAMME_PATH);
  });
});
