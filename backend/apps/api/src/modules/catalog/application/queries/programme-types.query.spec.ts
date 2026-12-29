import { describe, expect, it, vi } from 'vitest';

import { ProgrammeTypesQuery } from './programme-types.query.js';

/**
 * `TP-55`. The kinds come from the table, in a fixed order, with their names read defensively.
 */

function queryOver(rows: { code: string; name: unknown }[]) {
  const findMany = vi.fn().mockResolvedValue(rows);

  return {
    query: new ProgrammeTypesQuery({ programmeType: { findMany } } as never),
    findMany,
  };
}

describe('ProgrammeTypesQuery', () => {
  it('answers each code with its name in both languages', async () => {
    const { query } = queryOver([
      { code: 'day', name: { en: 'Day trip', ar: 'رحلة يوم' } },
      { code: 'package', name: { en: 'Package', ar: 'باقة' } },
    ]);

    await expect(query.run()).resolves.toEqual([
      { code: 'day', name: { en: 'Day trip', ar: 'رحلة يوم' } },
      { code: 'package', name: { en: 'Package', ar: 'باقة' } },
    ]);
  });

  it('asks for them in a settled order, so the form does not reshuffle between reads', async () => {
    const { query, findMany } = queryOver([]);

    await query.run();

    expect(findMany).toHaveBeenCalledWith(expect.objectContaining({ orderBy: { code: 'asc' } }));
  });

  /**
   * `name` is `jsonb`, so nothing in the type system guarantees its shape — the fault behind
   * `TP-33`'s empty city names, `TP-440`'s dropped place fields and `TP-43`'s thrown-away add-on
   * extras, every one of them a type that lied about the data.
   */
  it('survives a row whose name is not a translated column', async () => {
    const { query } = queryOver([{ code: 'route', name: null }]);

    await expect(query.run()).resolves.toEqual([{ code: 'route', name: { en: '', ar: '' } }]);
  });
});
