import { describe, expect, it } from 'vitest';

import type { PrismaService } from '../../../../platform/database/prisma.service.js';
import { ListCitiesQuery } from './list-cities.query.js';

function queryOver(rows: unknown[]): { query: ListCitiesQuery; lastArgs: () => unknown } {
  let seen: unknown;
  const prisma = {
    city: {
      findMany: (args: unknown) => {
        seen = args;
        return Promise.resolve(rows);
      },
    },
  } as unknown as PrismaService;

  return { query: new ListCitiesQuery(prisma), lastArgs: () => seen };
}

describe('the cities a visitor can start from', () => {
  it('reports how many programmes the visitor can see in each', async () => {
    const { query } = queryOver([
      { slug: 'luxor', name: { en: 'Luxor', ar: 'الأقصر' }, _count: { programmes: 4 } },
    ]);

    expect(await query.run()).toEqual([
      { slug: 'luxor', name: { en: 'Luxor', ar: 'الأقصر' }, programmeCount: 4 },
    ]);
  });

  it('keeps a city with no programme, because the prototype does', async () => {
    // "0 programmes" is honest about where we do not operate yet. Dropping the row here would
    // take the decision away from the screen, which is the only place that knows whether it
    // is drawing a chip, a card or a whole page.
    const { query } = queryOver([
      { slug: 'siwa', name: { en: 'Siwa', ar: 'سيوة' }, _count: { programmes: 0 } },
    ]);

    expect(await query.run()).toHaveLength(1);
  });

  it('counts only the programmes a visitor may see, at the moment asked', async () => {
    const { query, lastArgs } = queryOver([]);
    const now = new Date('2026-12-14T10:00:00.000Z');

    await query.run(now);

    // The rule itself is the catalogue's `visibleToVisitorsWhere`, tested in visibility.spec.ts.
    // What this asserts is that the count is filtered by it at all: without the filter a draft
    // programme would advertise a city as having something to book.
    expect(lastArgs()).toMatchObject({
      where: { active: true },
      select: {
        _count: {
          select: {
            programmes: {
              where: {
                programme: {
                  OR: [{ status: 'published' }, { status: 'scheduled', publishAt: { lte: now } }],
                },
              },
            },
          },
        },
      },
    });
  });

  it('leaves out a city switched off in the admin', async () => {
    const { query, lastArgs } = queryOver([]);

    await query.run();

    expect(lastArgs()).toMatchObject({ where: { active: true } });
  });
});
