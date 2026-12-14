import { describe, expect, it } from 'vitest';

import type { PrismaService } from '../../../../platform/database/prisma.service.js';
import { DealOffersQuery } from './deal-offers.query.js';

const NOW = new Date('2026-12-14T10:00:00.000Z');

/** A deal row as the database hands it over, with everything running unless a test says not. */
function dealRow(over: Record<string, unknown> = {}): Record<string, unknown> {
  return {
    offPct: '25',
    endsAt: new Date('2026-12-20T00:00:00.000Z'),
    rolling: false,
    seatLimit: null,
    seatsSold: 0,
    active: true,
    programme: {
      slug: 'cairo4',
      title: { en: 'Cairo in four days', ar: 'القاهرة في أربعة أيام' },
      basePriceMinor: 52000,
      currency: 'USD',
      ...((over['programme'] as Record<string, unknown>) ?? {}),
    },
    ...over,
  };
}

function queryOver(rows: unknown[]): { query: DealOffersQuery; lastArgs: () => unknown } {
  let seen: unknown;
  const prisma = {
    deal: {
      findMany: (args: unknown) => {
        seen = args;
        return Promise.resolve(rows);
      },
    },
  } as unknown as PrismaService;

  return { query: new DealOffersQuery(prisma), lastArgs: () => seen };
}

describe('the deals a visitor is shown', () => {
  it('prices the offer on the server, rounded the way the prototype rounds', async () => {
    const { query } = queryOver([dealRow()]);

    const [offer] = await query.run(NOW);

    // $520 less 25% is $390 exactly. The ticker shows both, and neither is computed in the
    // browser (D7).
    expect(offer).toMatchObject({
      programmeSlug: 'cairo4',
      offPct: 25,
      wasMinor: 52000,
      nowMinor: 39000,
      currency: 'USD',
    });
  });

  it('rounds to a whole unit, not to a fraction of one', async () => {
    // $520 less 7.5% is $481, not $481.00 and not $480.99. `discounted` is the same function
    // the golden file is checked against.
    const { query } = queryOver([dealRow({ offPct: '7.5' })]);

    const [offer] = await query.run(NOW);

    expect(offer?.nowMinor).toBe(48100);
  });

  it('drops a deal that has finished, so no ticker advertises yesterday', async () => {
    const { query } = queryOver([dealRow({ endsAt: new Date('2026-12-13T23:59:00.000Z') })]);

    expect(await query.run(NOW)).toEqual([]);
  });

  it('drops a deal that has sold out at the discount', async () => {
    // "6 seats left at this price" has to be true, which is ours and not the prototype's.
    const { query } = queryOver([dealRow({ seatLimit: 6, seatsSold: 6 })]);

    expect(await query.run(NOW)).toEqual([]);
  });

  it('reports no end date for a rolling deal rather than a countdown that restarts', async () => {
    const { query } = queryOver([dealRow({ rolling: true })]);

    const [offer] = await query.run(NOW);

    expect(offer?.endsAt).toBeNull();
    expect(offer?.offPct).toBe(25);
  });

  it('never advertises a programme a visitor cannot open', async () => {
    const { query, lastArgs } = queryOver([]);

    await query.run(NOW);

    expect(lastArgs()).toMatchObject({
      where: {
        active: true,
        programme: { OR: [{ status: 'published' }, { status: 'scheduled', publishAt: { lte: NOW } }] },
      },
    });
  });
});
