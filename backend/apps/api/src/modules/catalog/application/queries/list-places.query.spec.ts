import { describe, expect, it } from 'vitest';

import type { PrismaService } from '../../../../platform/database/prisma.service.js';
import { ListPlacesQuery } from './list-places.query.js';

/**
 * `places.body` is one jsonb column holding kicker, body and tip, and any of them may be
 * missing on a place nobody has finished writing. Unpacking it is the only thinking this query
 * does, so it is the only thing worth a test — and it is the thing that would otherwise be
 * done in the screen, once per screen.
 */
function queryOver(rows: unknown[]): { query: ListPlacesQuery; lastArgs: () => unknown } {
  let seen: unknown;
  const prisma = {
    place: {
      findMany: (args: unknown) => {
        seen = args;
        return Promise.resolve(rows);
      },
    },
  } as unknown as PrismaService;

  return { query: new ListPlacesQuery(prisma), lastArgs: () => seen };
}

const CAIRO = { slug: 'cairo', name: { en: 'Cairo', ar: 'القاهرة' } };

describe('the places a visitor reads about', () => {
  it('unpacks the kicker and the body out of the one json column', async () => {
    const { query } = queryOver([
      {
        slug: 'sphinx',
        name: { en: 'The Sphinx', ar: 'أبو الهول' },
        body: {
          kicker: { en: 'Giza plateau', ar: 'هضبة الجيزة' },
          body: { en: 'Carved from one ridge.', ar: 'منحوت من حافة واحدة.' },
          tip: { en: 'Go early.', ar: 'اذهب مبكرًا.' },
        },
        openingHours: '08:00 – 17:00',
        visitLength: '3 hrs',
        city: CAIRO,
      },
    ]);

    const [place] = await query.run();

    expect(place).toMatchObject({
      slug: 'sphinx',
      kicker: { en: 'Giza plateau', ar: 'هضبة الجيزة' },
      body: { en: 'Carved from one ridge.', ar: 'منحوت من حافة واحدة.' },
      openingHours: '08:00 – 17:00',
      visitLength: '3 hrs',
      city: { slug: 'cairo' },
    });
  });

  it('gives null, not undefined, for a field nobody has written', async () => {
    // A half-written place is the normal case while the admin is being filled in, and `null`
    // is what the contract promises. `undefined` would vanish from the JSON entirely and the
    // screen would read a missing key instead of an empty one.
    const { query } = queryOver([
      {
        slug: 'karnak',
        name: { en: 'Karnak', ar: 'الكرنك' },
        body: {},
        openingHours: null,
        visitLength: null,
        city: CAIRO,
      },
    ]);

    const [place] = await query.run();

    expect(place?.kicker).toBeNull();
    expect(place?.body).toBeNull();
    expect(place?.openingHours).toBeNull();
  });

  it('survives a row whose body column is null rather than an empty object', async () => {
    const { query } = queryOver([
      {
        slug: 'philae',
        name: { en: 'Philae', ar: 'فيلة' },
        body: null,
        openingHours: null,
        visitLength: null,
        city: CAIRO,
      },
    ]);

    await expect(query.run()).resolves.toHaveLength(1);
  });

  it('narrows to one city when asked, and to none when not', async () => {
    const { query, lastArgs } = queryOver([]);

    await query.run('luxor');
    expect(lastArgs()).toMatchObject({ where: { city: { slug: 'luxor' } } });

    await query.run();
    expect(lastArgs()).toMatchObject({ where: {} });
  });
});
