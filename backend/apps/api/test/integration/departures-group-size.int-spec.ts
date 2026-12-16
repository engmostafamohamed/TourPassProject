import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import { startApi, type TestApi } from '../setup/test-app.js';

/**
 * `UC-B02` — choose a date and travellers (`TP-42`, test `TP-313`).
 *
 * Here rather than beside the query because all three of this story's acceptance criteria are
 * claims about stored rows meeting stored limits:
 *
 *   - "only open dates with **enough seats for my group** can be chosen" needs a departure whose
 *     seats actually ran low, and a list that keeps it while refusing it.
 *   - "given the **minimum and maximum** group size, I cannot continue outside them" needs a
 *     schedule that says so. Every seeded programme allows 1 to 12, so the minimum is never
 *     reached by asking politely — the test raises one and puts it back.
 *   - "given children and infants, their **ages are asked**" needs the child rule the quote
 *     reports, and `pricing_rules` is empty in the seed, so the honest assertion is that the
 *     field is there and null (`D43` ruling 3: no seeded programme configures a child price).
 *
 * The two rows it changes are changed back in `afterAll`, and neither is a row a visitor's
 * booking depends on.
 */

const DEPARTURES = (slug: string, query = ''): string =>
  `/api/v1/website/programmes/${slug}/departures${query}`;

interface Departure {
  date: string;
  seatsLeft: number;
  full: boolean;
  fitsGroup: boolean | null;
  bookable: boolean;
}

interface Departures {
  onRequest: boolean;
  paused: boolean;
  limits: { minPax: number; maxPax: number };
  groupProblem: 'below_minimum' | 'above_maximum' | null;
  items: Departure[];
}

let api: TestApi;

/** A published programme that lists dates, with at least two of them still open. */
let slug: string;
let programmeId: string;
let limits: { minPax: number; maxPax: number };

/** The row the "not enough seats" case borrows, and what to put back into it. */
let borrowed: { date: string; seatsSold: number } | null = null;

beforeAll(async () => {
  api = await startApi();

  const programme = await api.prisma.programme.findFirstOrThrow({
    where: {
      status: 'published',
      schedule: { mode: { not: 'request' }, paused: false },
      departures: { some: { status: 'open', startDate: { gte: new Date() } } },
    },
    select: { id: true, slug: true, schedule: { select: { minPax: true, maxPax: true } } },
  });

  slug = programme.slug;
  programmeId = programme.id;
  limits = {
    minPax: programme.schedule?.minPax ?? 1,
    maxPax: programme.schedule?.maxPax ?? 12,
  };
});

afterAll(async () => {
  if (borrowed) {
    await api.prisma.departure.update({
      where: { programmeId_startDate: { programmeId, startDate: new Date(`${borrowed.date}T00:00:00Z`) } },
      data: { seatsSold: borrowed.seatsSold },
    });
  }

  await api.prisma.schedule.update({ where: { programmeId }, data: { minPax: limits.minPax } });
  await api.close();
});

describe('TP-42 the departures a group can choose from', () => {
  it('TP-42 reports the group limits even when no group was named', async () => {
    const reply = await api.browser().call<Departures>(DEPARTURES(slug));

    expect(reply.status).toBe(200);
    expect(reply.body.limits).toEqual(limits);
    // Nobody asked about a group, so the server says nothing about one rather than guessing.
    expect(reply.body.groupProblem).toBeNull();
    expect(reply.body.items.every((item) => item.fitsGroup === null)).toBe(true);
  });

  it('TP-42 marks every open date as fitting a group of one', async () => {
    const reply = await api.browser().call<Departures>(DEPARTURES(slug, '?travellers=1'));

    expect(reply.status).toBe(200);
    expect(reply.body.items.length).toBeGreaterThan(0);
    expect(reply.body.groupProblem).toBeNull();

    for (const item of reply.body.items) {
      expect(item.bookable).toBe(true);
      expect(item.fitsGroup).toBe(item.seatsLeft >= 1);
    }
  });

  it('TP-42 refuses a group over the booking maximum, on every date at once', async () => {
    const tooMany = limits.maxPax + 1;
    const reply = await api.browser().call<Departures>(DEPARTURES(slug, `?travellers=${String(tooMany)}`));

    expect(reply.status).toBe(200);
    expect(reply.body.groupProblem).toBe('above_maximum');
    // Not one date is offered: the ceiling is the booking's, so trying the next one is pointless.
    expect(reply.body.items.every((item) => item.fitsGroup === false)).toBe(true);
  });

  it('TP-42 refuses a group below the trip minimum, whatever date it picks', async () => {
    // Raised on purpose: all twelve seeded programmes run for one traveller, so nothing in the
    // seed can reach this rule. Put back in `afterAll`.
    await api.prisma.schedule.update({ where: { programmeId }, data: { minPax: 4 } });

    const reply = await api.browser().call<Departures>(DEPARTURES(slug, '?travellers=2'));

    expect(reply.body.limits.minPax).toBe(4);
    expect(reply.body.groupProblem).toBe('below_minimum');
    // Two people fit the coach perfectly well. What stops them is the trip's own minimum, and
    // saying "full" here would send them to try every other date for nothing.
    expect(reply.body.items.every((item) => item.fitsGroup === true)).toBe(true);

    await api.prisma.schedule.update({ where: { programmeId }, data: { minPax: limits.minPax } });
  });

  it('TP-42 keeps a date that ran low and refuses it for a group that no longer fits', async () => {
    const before = await api.browser().call<Departures>(DEPARTURES(slug, '?travellers=1'));
    const target = before.body.items[0];
    if (!target) throw new Error('The seed has no open departure to borrow.');

    const startDate = new Date(`${target.date}T00:00:00Z`);
    const row = await api.prisma.departure.findFirstOrThrow({
      where: { programmeId, startDate },
      select: { seats: true, seatsSold: true },
    });
    borrowed = { date: target.date, seatsSold: row.seatsSold };

    // Two seats left on that one date, and nothing touched on any other.
    await api.prisma.departure.update({
      where: { programmeId_startDate: { programmeId, startDate } },
      data: { seatsSold: row.seats - 2 },
    });

    const reply = await api.browser().call<Departures>(DEPARTURES(slug, '?travellers=3'));
    const after = reply.body.items.find((item) => item.date === target.date);

    expect(reply.body.groupProblem).toBeNull();
    // Still listed. A date a visitor cannot see looks like a trip that does not run; one they
    // can see with "2 seats left" tells them to travel with fewer people or pick another day.
    expect(after).toBeDefined();
    expect(after?.seatsLeft).toBe(2);
    expect(after?.full).toBe(false);
    expect(after?.fitsGroup).toBe(false);

    // Every other date still has its seats and still fits three.
    const others = reply.body.items.filter((item) => item.date !== target.date);
    expect(others.length).toBeGreaterThan(0);
    expect(others.every((item) => item.fitsGroup === true)).toBe(true);
  });

  it('TP-42 answers 404 for a programme nobody published, as every other date read does', async () => {
    const reply = await api.browser().call(DEPARTURES('no-such-programme', '?travellers=2'));

    expect(reply.status).toBe(404);
  });
});

describe('TP-42 the ages a child is asked about', () => {
  it('TP-42 reports the child age band with the price, so the form knows what to ask', async () => {
    const reply = await api
      .browser()
      .call<{ childAges: { from: number; to: number } | null; children: number; childMinor: number }>(
        `/api/v1/website/programmes/${slug}/quote?adults=2&children=1&infants=1`,
      );

    expect(reply.status).toBe(200);
    // Present on every quote, and null on a programme that charges no child price — which is
    // all twelve of them in the seed (`D43` ruling 3). A page reads the null and asks for no
    // children at all, rather than asking an age it would then ignore.
    expect(reply.body).toHaveProperty('childAges');
    expect(reply.body.childAges).toBeNull();
    expect(reply.body.children).toBe(0);
  });
});
