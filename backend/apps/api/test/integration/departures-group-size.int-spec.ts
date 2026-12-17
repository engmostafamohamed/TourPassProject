import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import { startApi, type TestApi } from '../setup/test-app.js';

/**
 * `UC-B02` — choose a date and travellers (`TP-42`, test `TP-313`).
 *
 * Here rather than beside the query because all three of this story's acceptance criteria are
 * claims about stored rows meeting stored limits: which dates have room for a group, whether a
 * group is inside the schedule's own minimum and maximum, and what the quote says a child costs.
 *
 * **It builds its own programme and deletes it again.** `backend-ci.yml` migrates an empty
 * database and never seeds it, which it says in a comment — "these tests create the accounts
 * they need through the API, so they do not depend on demo data and cannot be broken by it
 * changing". The first draft of this file read a seeded programme instead and passed on a
 * developer's machine, where the seed has been loaded, while failing in CI with `P2025` on
 * `Programme`: no record. That is this project's recurring fault in a new costume — the local
 * check was not the check CI runs.
 *
 * Building the rows also makes every assertion exact. Three dates with every seat free and one
 * with two left is a fixture that says what it is testing; "the departure the seed happens to
 * list first" is not, and it had to be put back afterwards.
 */

const DEPARTURES = (slug: string, query = ''): string =>
  `/api/v1/website/programmes/${slug}/departures${query}`;

/** The schedule this programme is given, and what every assertion below is measured against. */
const MIN_PAX = 2;
const MAX_PAX = 6;
const SEATS = 10;
/** One of the four dates is nearly sold out: `SEATS - 8` leaves two. */
const SOLD_ON_THE_BUSY_DATE = 8;
const SEATS_LEFT_ON_THE_BUSY_DATE = SEATS - SOLD_ON_THE_BUSY_DATE;

const DAY_MS = 86_400_000;

/** Unique per run, so a re-run never trips over rows the last one left behind. */
const slug = `tp42-group-size-${Date.now().toString(36)}`;

let api: TestApi;
let programmeId: string;

/** `2027-03-06` for a date `days` from now, in UTC: a trip date is a calendar day (D12). */
function dayFromNow(days: number): Date {
  const day = new Date(Date.now() + days * DAY_MS);

  return new Date(Date.UTC(day.getUTCFullYear(), day.getUTCMonth(), day.getUTCDate()));
}

/** Far enough ahead that the 12-hour cut-off cannot reach them, whatever time the suite runs. */
const dates = [dayFromNow(3), dayFromNow(4), dayFromNow(5), dayFromNow(6)];
const busyDate = dates[3] as Date;
const isoOf = (date: Date): string => date.toISOString().slice(0, 10);

beforeAll(async () => {
  api = await startApi();

  // `upsert`, because the seed may or may not have been loaded and either way the code has to
  // exist: in CI the database is empty, on a developer's machine it already holds all three.
  const type = await api.prisma.programmeType.upsert({
    where: { code: 'day' },
    update: {},
    create: { code: 'day', name: { en: 'Day trip', ar: 'رحلة يوم' } },
  });

  const programme = await api.prisma.programme.create({
    data: {
      slug,
      typeId: type.id,
      status: 'published',
      title: { en: 'A trip that exists only for this test', ar: 'رحلة للاختبار' },
      days: 1,
      nights: 0,
      basePriceMinor: 10_000,
      currency: 'USD',
      schedule: {
        create: {
          mode: 'daily',
          seatsPerDeparture: SEATS,
          cutoffHours: 12,
          minPax: MIN_PAX,
          maxPax: MAX_PAX,
        },
      },
      departures: {
        create: dates.map((startDate) => ({
          startDate,
          seats: SEATS,
          seatsSold: startDate.getTime() === busyDate.getTime() ? SOLD_ON_THE_BUSY_DATE : 0,
        })),
      },
    },
    select: { id: true },
  });

  programmeId = programme.id;
});

afterAll(async () => {
  // The schedule and the departures go with it: `Schedule` cascades, and nothing has booked a
  // seat on these dates, so there is no booking to orphan.
  if (programmeId) {
    await api.prisma.departure.deleteMany({ where: { programmeId } });
    await api.prisma.programme.delete({ where: { id: programmeId } });
  }

  await api.close();
});

describe('TP-42 the departures a group can choose from', () => {
  it('TP-42 lists every date and reports the limits when no group was named', async () => {
    const reply = await api.browser().call<Departures>(DEPARTURES(slug));

    expect(reply.status).toBe(200);
    expect(reply.body.limits).toEqual({ minPax: MIN_PAX, maxPax: MAX_PAX });
    expect(reply.body.items.map((item) => item.date)).toEqual(dates.map(isoOf));

    // Nobody asked about a group, so the server says nothing about one rather than guessing.
    expect(reply.body.groupProblem).toBeNull();
    expect(reply.body.items.every((item) => item.fitsGroup === null)).toBe(true);
  });

  it('TP-42 fits the smallest allowed group onto every date, busy one included', async () => {
    const reply = await api.browser().call<Departures>(DEPARTURES(slug, `?travellers=${String(MIN_PAX)}`));

    expect(reply.body.groupProblem).toBeNull();
    expect(reply.body.items).toHaveLength(dates.length);
    expect(reply.body.items.every((item) => item.fitsGroup === true)).toBe(true);

    const busy = reply.body.items.find((item) => item.date === isoOf(busyDate));
    expect(busy?.seatsLeft).toBe(SEATS_LEFT_ON_THE_BUSY_DATE);
  });

  it('TP-42 keeps the date that ran low and refuses it for a group that no longer fits', async () => {
    const tooManyForTheBusyDate = SEATS_LEFT_ON_THE_BUSY_DATE + 1;
    const reply = await api
      .browser()
      .call<Departures>(DEPARTURES(slug, `?travellers=${String(tooManyForTheBusyDate)}`));

    expect(reply.body.groupProblem).toBeNull();

    const busy = reply.body.items.find((item) => item.date === isoOf(busyDate));
    // Still listed. A date a visitor cannot see looks like a trip that does not run; one they
    // can see reading "2 seats left" tells them to travel with fewer people or pick another day.
    expect(busy).toBeDefined();
    expect(busy?.full).toBe(false);
    expect(busy?.seatsLeft).toBe(SEATS_LEFT_ON_THE_BUSY_DATE);
    expect(busy?.fitsGroup).toBe(false);

    const others = reply.body.items.filter((item) => item.date !== isoOf(busyDate));
    expect(others).toHaveLength(dates.length - 1);
    expect(others.every((item) => item.fitsGroup === true)).toBe(true);
  });

  it('TP-42 refuses a group below the trip minimum, whatever date it picks', async () => {
    const reply = await api
      .browser()
      .call<Departures>(DEPARTURES(slug, `?travellers=${String(MIN_PAX - 1)}`));

    expect(reply.body.groupProblem).toBe('below_minimum');
    // One person fits the coach perfectly well. What stops them is the trip's own minimum, and
    // answering "full" here would send them to try every other date for nothing.
    expect(reply.body.items.every((item) => item.fitsGroup === true)).toBe(true);
  });

  it('TP-42 refuses a group over the booking maximum although the seats are there', async () => {
    const tooMany = MAX_PAX + 1;
    // The point of the whole rule: every free date has SEATS (10) seats and still cannot take 7,
    // because the ceiling is the booking's and not the coach's. A page comparing `seatsLeft`
    // on its own would have offered all four.
    expect(tooMany).toBeLessThan(SEATS);

    const reply = await api.browser().call<Departures>(DEPARTURES(slug, `?travellers=${String(tooMany)}`));

    expect(reply.body.groupProblem).toBe('above_maximum');
    expect(reply.body.items.every((item) => item.fitsGroup === false)).toBe(true);
    expect(reply.body.items.every((item) => item.seatsLeft >= tooMany || item.date === isoOf(busyDate))).toBe(
      true,
    );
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
      .call<Quote>(`/api/v1/website/programmes/${slug}/quote?adults=2&children=1&infants=1`);

    expect(reply.status).toBe(200);
    // Present on every quote, and null on a programme that charges no child price — which this
    // one is, and so are all twelve in the seed (`D43` ruling 3). A page reads the null and asks
    // for no children at all, rather than an age it would then ignore. `children` coming back 0
    // for the one that was asked for is the same ruling seen from the other side.
    expect(reply.body).toHaveProperty('childAges');
    expect(reply.body.childAges).toBeNull();
    expect(reply.body.children).toBe(0);
  });

  it('TP-42 reports the band a programme does charge a child price for', async () => {
    await api.prisma.pricingRule.create({
      data: { programmeId, kind: 'child', childAgeFrom: 3, childAgeTo: 10, pct: 60 },
    });

    try {
      const reply = await api
        .browser()
        .call<Quote>(`/api/v1/website/programmes/${slug}/quote?adults=2&children=1`);

      expect(reply.body.childAges).toEqual({ from: 3, to: 10 });
      // Charged now, and at the rule's own share rather than the 70% default.
      expect(reply.body.children).toBe(1);
      expect(reply.body.childMinor).toBe(6_000);
    } finally {
      await api.prisma.pricingRule.deleteMany({ where: { programmeId } });
    }
  });
});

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

interface Quote {
  childAges: { from: number; to: number } | null;
  children: number;
  childMinor: number;
}
