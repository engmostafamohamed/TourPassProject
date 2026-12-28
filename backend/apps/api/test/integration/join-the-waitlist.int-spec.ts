import { afterAll, afterEach, beforeAll, describe, expect, it } from 'vitest';

import { startApi, type Browser, type TestApi } from '../setup/test-app.js';

/**
 * `TP-47` / `UC-B07`: joining the waitlist of a date this party cannot book.
 *
 * It needs a database because the criteria are claims about rows. "I join its waitlist" is a row
 * with the right contact details in it; "I am not added twice" is a **unique index** doing its
 * job, which no unit test can show — the whole point is that two submits a millisecond apart
 * both read "not waiting" and only one row survives.
 *
 * It builds its own programmes and departures. An integration test may not read a seeded row: CI
 * migrates an empty database and never seeds it, and the seed stores no waitlist entry at all.
 */

const WAITLIST = '/api/v1/website/waitlist';

const run = Date.now().toString(36);
const slug = `tp47-trip-${run}`;
const slowSlug = `tp47-closed-${run}`;
const draftSlug = `tp47-draft-${run}`;
const email = (name: string): string => `tp47.${name}.${run}@example.invalid`;

const SEATS = 8;
const MAX_PAX = 8;
const DAY_MS = 86_400_000;

let api: TestApi;
let programmeId: string;
let slowProgrammeId: string;
let draftProgrammeId: string;
/** A date with every seat free, 30 days out. */
let roomyDate: string;
/** The same trip, 31 days out, with every seat sold. */
let fullDate: string;
/** The same trip, 32 days out, with two seats left. */
let twoLeftDate: string;
/** On `slowProgrammeId`, whose cut-off has already passed. */
let closedDate: string;

interface Joined {
  entryId: string;
  date: string;
  travellers: number;
  alreadyWaiting: boolean;
}

interface Problem {
  code: string;
  status: number;
  title: string;
  details?: {
    fields?: { path: string; reason: string; message: string }[];
    retryAfterSeconds?: number;
  };
}

const body = (over: Record<string, unknown> = {}): Record<string, unknown> => ({
  programme: slug,
  date: fullDate,
  name: 'Nour Hassan',
  email: email('nour'),
  phone: '01001234567',
  travellers: 2,
  locale: 'en',
  ...over,
});

const join = (
  browser: Browser,
  payload: Record<string, unknown> = {},
): Promise<{ status: number; body: Joined & Problem; headers: Headers }> =>
  browser
    .call<Joined & Problem>(WAITLIST, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(body(payload)),
    })
    .then((reply) => ({ status: reply.status, body: reply.body, headers: reply.headers }));

const entriesFor = (
  date: string,
): Promise<
  {
    id: string;
    name: string;
    email: string;
    phone: string | null;
    pax: number;
    locale: string;
    status: string;
    offeredAt: Date | null;
    offerExpiresAt: Date | null;
    createdAt: Date;
  }[]
> =>
  api.prisma.waitlistEntry.findMany({
    where: { departure: { startDate: new Date(`${date}T00:00:00.000Z`), programmeId } },
    orderBy: { createdAt: 'asc' },
    select: {
      id: true,
      name: true,
      email: true,
      phone: true,
      pax: true,
      locale: true,
      status: true,
      offeredAt: true,
      offerExpiresAt: true,
      createdAt: true,
    },
  });

const utcDay = (daysFromNow: number): Date => {
  const day = new Date(Date.now() + daysFromNow * DAY_MS);

  return new Date(Date.UTC(day.getUTCFullYear(), day.getUTCMonth(), day.getUTCDate()));
};

beforeAll(async () => {
  api = await startApi();

  const type = await api.prisma.programmeType.upsert({
    where: { code: 'package' },
    update: {},
    create: { code: 'package', name: { en: 'Package', ar: 'باقة' } },
  });

  const roomy = utcDay(30);
  const full = utcDay(31);
  const twoLeft = utcDay(32);
  roomyDate = roomy.toISOString().slice(0, 10);
  fullDate = full.toISOString().slice(0, 10);
  twoLeftDate = twoLeft.toISOString().slice(0, 10);

  const trip = (
    tripSlug: string,
    over: Record<string, unknown> = {},
  ): Parameters<typeof api.prisma.programme.create>[0]['data'] => ({
    slug: tripSlug,
    typeId: type.id,
    status: 'published',
    title: { en: 'A trip that exists only for this test', ar: 'رحلة للاختبار' },
    days: 3,
    nights: 2,
    basePriceMinor: 10_000,
    currency: 'USD',
    depositPct: 20,
    policy: { freeH: 48 },
    schedule: {
      create: { mode: 'dates', seatsPerDeparture: SEATS, cutoffHours: 12, minPax: 1, maxPax: MAX_PAX },
    },
    ...over,
  });

  programmeId = (
    await api.prisma.programme.create({
      data: {
        ...trip(slug),
        departures: {
          create: [
            { startDate: roomy, seats: SEATS, seatsSold: 0 },
            { startDate: full, seats: SEATS, seatsSold: SEATS },
            { startDate: twoLeft, seats: SEATS, seatsSold: SEATS - 2 },
          ],
        },
      },
      select: { id: true },
    })
  ).id;

  // A trip whose cut-off is a month, so a departure ten days out is already past it. Written as
  // the cut-off rather than as a date in the past, because `ListDeparturesQuery` and
  // `isBookable` disagree about a date that has gone — one filters it out, the other calls it
  // unbookable — and this test is about the second.
  const closed = utcDay(10);
  closedDate = closed.toISOString().slice(0, 10);
  slowProgrammeId = (
    await api.prisma.programme.create({
      data: {
        ...trip(slowSlug, {
          schedule: {
            create: {
              mode: 'dates',
              seatsPerDeparture: SEATS,
              cutoffHours: 24 * 30,
              minPax: 1,
              maxPax: MAX_PAX,
            },
          },
        }),
        // **Every seat free**, which is what makes this a test of the order. With the date full
        // too, the seats check is false anyway and swapping the two rules passes.
        departures: { create: [{ startDate: closed, seats: SEATS, seatsSold: 0 }] },
      },
      select: { id: true },
    })
  ).id;

  draftProgrammeId = (
    await api.prisma.programme.create({
      data: {
        ...trip(draftSlug, { status: 'draft' }),
        departures: { create: [{ startDate: full, seats: SEATS, seatsSold: SEATS }] },
      },
      select: { id: true },
    })
  ).id;
});

afterEach(async () => {
  await api.prisma.waitlistEntry.deleteMany({
    where: { departure: { programmeId: { in: [programmeId, slowProgrammeId, draftProgrammeId] } } },
  });
});

afterAll(async () => {
  const ids = [programmeId, slowProgrammeId, draftProgrammeId].filter(Boolean);

  if (ids.length > 0) {
    // `departures` is `ON DELETE RESTRICT` from the programme, and `waitlist_entries` cascades
    // from the departure — so the entries go with their departure and the departure goes first.
    await api.prisma.departure.deleteMany({ where: { programmeId: { in: ids } } });
    await api.prisma.programme.deleteMany({ where: { id: { in: ids } } });
  }

  await api.close();
});

describe('TP-47 criterion 1: a full departure takes a name, an address and a party size', () => {
  it('TP-47 writes the entry and answers it', async () => {
    const reply = await join(api.browser(), { travellers: 3 });

    expect(reply.status).toBe(201);
    expect(reply.body).toMatchObject({ date: fullDate, travellers: 3, alreadyWaiting: false });

    const rows = await entriesFor(fullDate);

    expect(rows).toHaveLength(1);
    expect(rows[0]).toMatchObject({
      id: reply.body.entryId,
      name: 'Nour Hassan',
      email: email('nour'),
      pax: 3,
      locale: 'en',
      status: 'waiting',
    });
  });

  it('TP-47 stores one spelling of the address and the number', async () => {
    // Without this the unique index sees nothing: `NOUR@Example.COM` and `nour@example.com`
    // would be two rows on one departure, and the person who typed each would be two people.
    // The number is E.164 for the reason `TP-44` made the booking's lead E.164 — a visitor who
    // books with one spelling and waits with another is one customer, not two.
    const reply = await join(api.browser(), {
      email: `NOUR.Caps.${run}@Example.INVALID`.toUpperCase(),
      phone: ' 0100 123 45 67 ',
    });

    expect(reply.status).toBe(201);

    const rows = await entriesFor(fullDate);

    expect(rows[0]?.email).toBe(`nour.caps.${run}@example.invalid`);
    expect(rows[0]?.phone).toBe('+201001234567');
  });

  it('TP-47 keeps the language the visitor was reading', async () => {
    // The offer is an email written to a person, and this request is the only moment anybody
    // knows which language to write it in.
    await join(api.browser(), { locale: 'ar' });

    expect((await entriesFor(fullDate))[0]?.locale).toBe('ar');
  });

  it('TP-47 takes a party the date cannot fit, although it is not empty', async () => {
    // The dead end this story closes. Two seats left and four travellers: `TP-42` renders that
    // date disabled and offered nothing, and the prototype's own form opens only on a date with
    // no seats at all — so its family of four could neither book nor wait.
    const reply = await join(api.browser(), { date: twoLeftDate, travellers: 4 });

    expect(reply.status).toBe(201);
    expect((await entriesFor(twoLeftDate))[0]?.pax).toBe(4);
  });

  it('TP-47 accepts a phone number, or none at all', async () => {
    // Optional on purpose: the offer goes by email (`UC-J03`) and nothing can be sent to a
    // WhatsApp number until `v1.4.0`, so refusing a visitor who has not got one would collect
    // nothing and lose them.
    const reply = await join(api.browser(), { phone: null });

    expect(reply.status).toBe(201);
    expect((await entriesFor(fullDate))[0]?.phone).toBeNull();
  });

  it('TP-47 refuses when there is room for this party right now', async () => {
    const reply = await join(api.browser(), { date: roomyDate, travellers: 2 });

    // The happy refusal, and it has a code of its own because every other 409 this API answers
    // is bad news: a page told `DEPARTURE_FULL` would say the opposite of what happened.
    expect(reply.status).toBe(409);
    expect(reply.body.code).toBe('WAITLIST_NOT_NEEDED');
    expect(await entriesFor(roomyDate)).toHaveLength(0);
  });

  it('TP-47 refuses a date past its cut-off before offering to let them book it', async () => {
    const reply = await api.browser().call<Problem>(WAITLIST, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(body({ programme: slowSlug, date: closedDate })),
    });

    // This date has every seat free *and* is past its cut-off, so both rules would fire. The
    // cut-off is the one reported: nobody will ever be offered this date, and "there is room,
    // book it" would send them to a booking form that refuses them.
    expect(reply.status).toBe(409);
    expect(reply.body.code).toBe('DEPARTURE_CLOSED');
  });

  it('TP-47 refuses a party above the booking maximum', async () => {
    // The prototype clamps its form to 20 whatever the programme sells, which stores a party
    // `UC-J03` can never offer anything to: above `maxPax` fits no date, ever.
    const reply = await join(api.browser(), { travellers: MAX_PAX + 1 });

    expect(reply.status).toBe(422);
    expect(reply.body.details?.fields?.[0]).toMatchObject({
      path: 'travellers',
      reason: 'above_maximum',
    });
    expect(await entriesFor(fullDate)).toHaveLength(0);
  });

  it('TP-47 refuses a date with no departure', async () => {
    const reply = await join(api.browser(), { date: utcDay(200).toISOString().slice(0, 10) });

    expect(reply.status).toBe(404);
  });

  it('TP-47 refuses a programme a visitor cannot see', async () => {
    const reply = await join(api.browser(), { programme: draftSlug });

    expect(reply.status).toBe(404);
    // Not "no such date" and not an empty 200: a draft programme must be as invisible here as it
    // is in the catalogue, or this endpoint answers whether an unpublished trip exists.
    expect(
      await api.prisma.waitlistEntry.count({ where: { departure: { programmeId: draftProgrammeId } } }),
    ).toBe(0);
  });

  it('TP-47 refuses a body that is missing the address', async () => {
    const reply = await api.browser().call<Problem>(WAITLIST, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ programme: slug, date: fullDate, name: 'Nour', travellers: 2 }),
    });

    expect(reply.status).toBe(422);
    expect(reply.body.details?.fields?.some((field) => field.path === 'email')).toBe(true);
  });
});

describe('TP-47 criterion 3: the same person is not added twice', () => {
  it('TP-47 answers the entry already there and writes nothing', async () => {
    const first = await join(api.browser(), { travellers: 4 });
    const second = await join(api.browser(), { travellers: 4 });

    expect(first.status).toBe(201);
    expect(second.status).toBe(201);
    expect(second.body.entryId).toBe(first.body.entryId);
    expect(second.body.alreadyWaiting).toBe(true);
    expect(await entriesFor(fullDate)).toHaveLength(1);
  });

  it('TP-47 keeps the first party size when a second submit disagrees', async () => {
    await join(api.browser(), { travellers: 4 });
    const second = await join(api.browser(), { travellers: 2 });

    // Overwriting their party from a form they may have mistyped is a change nobody asked for,
    // and the reply says what the list holds rather than what was just sent.
    expect(second.body.travellers).toBe(4);
    expect((await entriesFor(fullDate))[0]?.pax).toBe(4);
  });

  it('TP-47 makes one row of six submits at once', async () => {
    // The reason the index is the check and not a query: six transactions all read "not waiting"
    // and all insert. Six and not two, because two is a window narrow enough to close by luck —
    // `TP-99` and `TP-101` both passed a broken version with two racers.
    const replies = await Promise.all(
      Array.from({ length: 6 }, () => join(api.browser(), { travellers: 2 })),
    );

    for (const reply of replies) expect(reply.status).toBe(201);

    const rows = await entriesFor(fullDate);

    expect(rows).toHaveLength(1);
    expect(new Set(replies.map((reply) => reply.body.entryId)).size).toBe(1);
  });

  it('TP-47 treats a different address as a different person', async () => {
    const first = await join(api.browser(), { email: email('first'), travellers: 2 });
    const second = await join(api.browser(), { email: email('second'), travellers: 2 });

    const rows = await entriesFor(fullDate);

    expect(rows).toHaveLength(2);
    expect(rows.map((row) => row.id)).toEqual([first.body.entryId, second.body.entryId]);
  });

  it('TP-47 lets somebody who withdrew come back, in the same row', async () => {
    const first = await join(api.browser(), { travellers: 2 });
    await api.prisma.waitlistEntry.update({
      where: { id: first.body.entryId },
      data: { status: 'removed' },
    });

    const again = await join(api.browser(), { travellers: 5 });

    expect(again.body.entryId).toBe(first.body.entryId);
    expect(again.body.alreadyWaiting).toBe(false);
    expect((await entriesFor(fullDate))[0]).toMatchObject({ status: 'waiting', pax: 5 });
  });

  it('TP-47 clears a lapsed offer when the entry is revived', async () => {
    const first = await join(api.browser(), { travellers: 2 });
    await api.prisma.waitlistEntry.update({
      where: { id: first.body.entryId },
      data: {
        status: 'expired',
        offeredAt: new Date(Date.now() - 2 * DAY_MS),
        offerExpiresAt: new Date(Date.now() - DAY_MS),
      },
    });

    await join(api.browser(), { travellers: 2 });

    // Last month's offer left on a waiting entry would make `UC-J03` read somebody who is
    // waiting as somebody already deciding, and skip them for ever.
    expect((await entriesFor(fullDate))[0]).toMatchObject({
      status: 'waiting',
      offeredAt: null,
      offerExpiresAt: null,
    });
  });

  it('TP-47 blocks a second entry for somebody already offered a seat', async () => {
    const first = await join(api.browser(), { travellers: 2 });
    await api.prisma.waitlistEntry.update({
      where: { id: first.body.entryId },
      data: { status: 'offered', offeredAt: new Date(), offerExpiresAt: new Date(Date.now() + DAY_MS) },
    });

    const again = await join(api.browser(), { travellers: 2 });

    // Reviving this would throw away the offer they are in the middle of answering.
    expect(again.body.alreadyWaiting).toBe(true);
    expect((await entriesFor(fullDate))[0]?.status).toBe('offered');
  });
});

describe('TP-47 criterion 2: a freed seat is offered to the oldest entries that fit', () => {
  it('TP-47 leaves the queue TP-78 reads, in the order it reads it in', async () => {
    // `TP-78` is what offers the seat, and it is built: `offer-freed-seats.int-spec.ts` covers
    // the whole of criterion 2. What this story owes it is the queue — the oldest entry first,
    // which is the index `(departure_id, status, created_at)`. Left here as a sentence rather
    // than deleted, because the criterion belongs to this issue and a reader should be told
    // where its test went.
    const first = await join(api.browser(), { email: email('queued-first'), travellers: 2 });
    const second = await join(api.browser(), { email: email('queued-second'), travellers: 2 });

    expect((await entriesFor(fullDate)).map((row) => row.id)).toEqual([
      first.body.entryId,
      second.body.entryId,
    ]);
  });
});

describe('TP-47: the per-IP limit on a public form that collects addresses (D19)', () => {
  let limited: TestApi;
  const perIpLimit = 3;

  beforeAll(async () => {
    // Set before the application is built: `ConfigService` reads the environment once, in its
    // constructor. The suite's own config raises this to 1000 for every other file, which is why
    // none of the tests above trips over it.
    process.env['RATE_LIMIT_IP_MAX'] = String(perIpLimit);
    limited = await startApi();
  });

  afterAll(async () => {
    await limited.close();
    delete process.env['RATE_LIMIT_IP_MAX'];
  });

  it('TP-47 refuses a flood from one network, with Retry-After', async () => {
    // The guard being *on this route* is the thing worth testing: a missing `@UseGuards` is
    // invisible to the compiler, to lint and to every other test in this file.
    for (let attempt = 1; attempt <= perIpLimit; attempt += 1) {
      const reply = await limited.browser().call(WAITLIST, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify(body({ email: email(`flood-${String(attempt)}`) })),
      });

      expect(reply.status, `attempt ${String(attempt)}`).toBe(201);
    }

    const blocked = await limited.browser().call<Problem>(WAITLIST, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(body({ email: email('flood-last') })),
    });

    expect(blocked.status).toBe(429);
    expect(blocked.body.code).toBe('RATE_LIMITED');
    expect(blocked.body.title).not.toContain('ThrottlerException');
    expect(Number(blocked.headers.get('retry-after'))).toBeGreaterThan(0);

    await api.prisma.waitlistEntry.deleteMany({ where: { departure: { programmeId } } });
  });
});
