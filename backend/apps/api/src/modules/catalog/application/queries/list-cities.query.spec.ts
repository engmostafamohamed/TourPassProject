import { describe, expect, it } from 'vitest';

import type { PrismaService } from '../../../../platform/database/prisma.service.js';
import { StorageClient, storageSettings } from '../../../../platform/storage/index.js';
import { ListCitiesQuery } from './list-cities.query.js';

/**
 * A real `StorageClient`, not a double: `publicUrl` is a pure function over the environment and
 * touches no network, so faking it would only prove the fake agrees with itself.
 */
function storageOver(bucket = true): StorageClient {
  return new StorageClient(
    bucket
      ? storageSettings({
          STORAGE_ENDPOINT: 'http://minio.test:9000',
          STORAGE_BUCKET: 'tourpass',
          STORAGE_ACCESS_KEY_ID: 'an-access-key-id',
          STORAGE_SECRET_ACCESS_KEY: 'a-secret-access-key',
          STORAGE_PUBLIC_URL: 'https://cdn.example.test',
        })
      : undefined,
  );
}

/** One stored photograph, as `PHOTO_SELECT` returns it. */
const PHOTO = {
  storageKey: 'catalog/photos/great-sphinx-of-giza-2.jpg',
  alt: { en: 'The Great Sphinx of Giza', ar: 'أبو الهول بالجيزة' },
  width: 1000,
  height: 746,
};

function queryOver(
  rows: unknown[],
  storage: StorageClient = storageOver(),
): { query: ListCitiesQuery; lastArgs: () => unknown } {
  let seen: unknown;
  const prisma = {
    city: {
      findMany: (args: unknown) => {
        seen = args;
        return Promise.resolve(rows);
      },
    },
  } as unknown as PrismaService;

  return { query: new ListCitiesQuery(prisma, storage), lastArgs: () => seen };
}

describe('the cities a visitor can start from', () => {
  it('reports how many programmes the visitor can see in each', async () => {
    const { query } = queryOver([
      { slug: 'luxor', name: { en: 'Luxor', ar: 'الأقصر' }, _count: { programmes: 4 } },
    ]);

    expect(await query.run()).toEqual([
      { slug: 'luxor', name: { en: 'Luxor', ar: 'الأقصر' }, programmeCount: 4, photo: null },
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

  it('answers the whole address of its photograph, built from the environment', async () => {
    const { query } = queryOver([
      { slug: 'giza', name: { en: 'Giza', ar: 'الجيزة' }, _count: { programmes: 2 }, photo: PHOTO },
    ]);

    const [city] = await query.run();

    // The address and not the key: a page that joined a base URL to a key would have to be
    // redeployed to follow the bucket, and this one does not (`TP-452`).
    expect(city?.photo).toEqual({
      url: 'https://cdn.example.test/catalog/photos/great-sphinx-of-giza-2.jpg',
      alt: { en: 'The Great Sphinx of Giza', ar: 'أبو الهول بالجيزة' },
      width: 1000,
      height: 746,
    });
  });

  it('answers no photograph when no bucket is configured, rather than a broken address', async () => {
    // A clone with no MinIO running has rows whose bytes are nowhere. A URL pointing at nothing
    // is worse than none: the page reserves the space and then shows a broken image.
    const { query } = queryOver(
      [{ slug: 'giza', name: { en: 'Giza', ar: 'الجيزة' }, _count: { programmes: 2 }, photo: PHOTO }],
      storageOver(false),
    );

    expect((await query.run())[0]?.photo).toBeNull();
  });

  it('leaves out a city switched off in the admin', async () => {
    const { query, lastArgs } = queryOver([]);

    await query.run();

    expect(lastArgs()).toMatchObject({ where: { active: true } });
  });
});
