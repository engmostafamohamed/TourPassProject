import { afterAll, afterEach, beforeAll, describe, expect, it } from 'vitest';

import { OfferWaitlistSeatsCommand } from '../../src/modules/availability/application/commands/offer-waitlist-seats.command.js';
import { FindDeparturesWithWaitingQuery } from '../../src/modules/availability/application/queries/departures-with-waiting.query.js';
import { OfferWaitlistSeatsJob } from '../../src/modules/availability/jobs/offer-waitlist-seats.job.js';
import { withQuote } from '../setup/quote.js';
import { startApi, type Browser, type TestApi } from '../setup/test-app.js';

/**
 * `TP-78` / `UC-J03`: giving a freed seat to the people waiting for it.
 *
 * Almost nothing here can be shown without a database, because almost every claim is about rows
 * and about time. "The oldest entries that fit are offered them" is an ordering over
 * `created_at`; "the seats are held" is `seatsLeft` answering a *different* number to the public
 * than the coach really has free; "it expires and the next person is offered" is two writes in
 * one pass, in that order. And the token only exists in one place — the email — so the only way
 * to test the link is to read it out of the message, which is what a recipient does.
 *
 * It builds its own programmes and departures and deletes them again. An integration test may
 * not read a seeded row: CI migrates an empty database and never seeds it, and the seed stores
 * no waitlist entry at all.
 */

const WAITLIST = '/api/v1/website/waitlist';
const DAY_MS = 86_400_000;

const run = Date.now().toString(36);
const slug = `tp78-trip-${run}`;
const otherSlug = `tp78-other-${run}`;
const slowSlug = `tp78-closed-${run}`;
const email = (name: string): string => `tp78.${name}.${run}@example.invalid`;

const SEATS = 10;
const MAX_PAX = 8;

let api: TestApi;
let offerSeats: OfferWaitlistSeatsCommand;
let departuresWithWaiting: FindDeparturesWithWaitingQuery;
let job: OfferWaitlistSeatsJob;

let programmeId: string;
let otherProgrammeId: string;
let slowProgrammeId: string;
/** The date under test: every seat sold, so everybody has to wait for one. */
let fullDate: string;
let fullDepartureId: string;
/** The same party's date on another trip, for a link carried onto the wrong date. */
let otherDate: string;
let otherDepartureId: string;
/** Four seats free, and past its cut-off, so nobody could book it even if it were offered. */
let closedDepartureId: string;

interface Entry {
  id: string;
  email: string;
  pax: number;
  status: string;
  offeredAt: Date | null;
  offerExpiresAt: Date | null;
  offerTokenHash: string | null;
}

interface Problem {
  code: string;
  status: number;
  title: string;
  details?: { fields?: { path: string; reason: string; message: string }[] };
}

const utcDay = (daysFromNow: number): Date => {
  const day = new Date(Date.now() + daysFromNow * DAY_MS);

  return new Date(Date.UTC(day.getUTCFullYear(), day.getUTCMonth(), day.getUTCDate()));
};

/**
 * Puts somebody on the list, through the real endpoint, and ages the row.
 *
 * `createdAt` is `now()` for every entry a test makes, and the whole criterion is an order over
 * it — so a test that inserted three entries in the same millisecond would assert "oldest first"
 * against an order the database chose. `minutesAgo` is what makes the order a fact.
 */
async function joinList(
  who: string,
  travellers: number,
  minutesAgo: number,
  over: Record<string, unknown> = {},
): Promise<string> {
  const reply = await api.browser().call<{ entryId: string }>(WAITLIST, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({
      programme: slug,
      date: fullDate,
      name: `${who} Waiting`,
      email: email(who),
      travellers,
      locale: 'en',
      ...over,
    }),
  });

  if (reply.status !== 201) {
    throw new Error(`could not join the list: ${String(reply.status)} ${JSON.stringify(reply.body)}`);
  }

  await api.prisma.waitlistEntry.update({
    where: { id: reply.body.entryId },
    data: { createdAt: new Date(Date.now() - minutesAgo * 60_000) },
  });

  return reply.body.entryId;
}

const entry = (id: string): Promise<Entry> =>
  api.prisma.waitlistEntry.findUniqueOrThrow({
    where: { id },
    select: {
      id: true,
      email: true,
      pax: true,
      status: true,
      offeredAt: true,
      offerExpiresAt: true,
      offerTokenHash: true,
    },
  });

/** Every message written to this run's addresses, oldest first. */
const outbox = () =>
  api.prisma.outboxMessage.findMany({
    where: { toEmail: { endsWith: `${run}@example.invalid` } },
    orderBy: { createdAt: 'asc' },
  });

/**
 * The token out of the email, which is the only copy of it in the world.
 *
 * Deliberately parsed out of `bookUrl` rather than returned by the command: the command gives it
 * to nobody, and a test that could read it from the database would be testing a table the real
 * recipient never sees.
 */
async function tokenFor(who: string): Promise<string> {
  const messages = await outbox();
  const message = messages.find((row) => row.toEmail === email(who));

  if (!message) throw new Error(`no message for ${who}`);

  const payload = message.payload as { bookUrl: string };
  const token = new URL(payload.bookUrl).searchParams.get('offer');

  if (!token) throw new Error(`no offer token in ${payload.bookUrl}`);

  return token;
}

const bookingBody = (over: Record<string, unknown> = {}): Record<string, unknown> => ({
  programme: slug,
  date: fullDate,
  adults: 2,
  children: 0,
  infants: 0,
  singleRooms: 0,
  addons: [],
  lead: { fullName: 'Hala Mansour', email: email('hala'), phone: '+201001239078' },
  travellers: [
    { fullName: 'Hala Mansour', ageGroup: 'adult' },
    { fullName: 'Karim Mansour', ageGroup: 'adult' },
  ],
  ...over,
});

const bookWith = async (
  browser: Browser,
  over: Record<string, unknown> = {},
): Promise<{ status: number; body: { ref?: string } & Problem }> => {
  const reply = await browser.call<{ ref?: string } & Problem>('/api/v1/website/bookings', {
    method: 'POST',
    headers: {
      'content-type': 'application/json',
      'idempotency-key': `tp78-${Math.random().toString(36).slice(2)}`,
    },
    body: JSON.stringify(await withQuote(browser, bookingBody(over))),
  });

  return { status: reply.status, body: reply.body };
};

/** Frees seats on the date under test, the way a cancellation or a lapsed hold would. */
const freeSeats = (count: number): Promise<unknown> =>
  api.prisma.departure.update({
    where: { id: fullDepartureId },
    data: { seatsSold: SEATS - count },
  });

beforeAll(async () => {
  api = await startApi();
  offerSeats = api.get(OfferWaitlistSeatsCommand);
  departuresWithWaiting = api.get(FindDeparturesWithWaitingQuery);
  job = api.get(OfferWaitlistSeatsJob);

  const type = await api.prisma.programmeType.upsert({
    where: { code: 'package' },
    update: {},
    create: { code: 'package', name: { en: 'Package', ar: 'باقة' } },
  });

  const full = utcDay(40);
  const other = utcDay(41);
  const closed = utcDay(3);
  fullDate = full.toISOString().slice(0, 10);
  otherDate = other.toISOString().slice(0, 10);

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
      create: {
        mode: 'dates',
        seatsPerDeparture: SEATS,
        cutoffHours: 12,
        minPax: 1,
        maxPax: MAX_PAX,
      },
    },
    ...over,
  });

  programmeId = (
    await api.prisma.programme.create({
      data: {
        ...trip(slug),
        departures: { create: [{ startDate: full, seats: SEATS, seatsSold: SEATS }] },
      },
      select: { id: true },
    })
  ).id;

  otherProgrammeId = (
    await api.prisma.programme.create({
      data: {
        ...trip(otherSlug),
        departures: { create: [{ startDate: other, seats: SEATS, seatsSold: SEATS }] },
      },
      select: { id: true },
    })
  ).id;

  // A trip whose cut-off is a month, so a date three days out is already past it. Written as the
  // cut-off rather than as a date in the past, because `FindDeparturesWithWaitingQuery` filters
  // a past date out in SQL and this test is about the rule, not the filter.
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
        // **Four seats free**, which is what makes this a test of the cut-off. With the date full
        // too, there is nothing to offer anyway and dropping the rule passes.
        departures: { create: [{ startDate: closed, seats: SEATS, seatsSold: SEATS - 4 }] },
      },
      select: { id: true },
    })
  ).id;

  fullDepartureId = (
    await api.prisma.departure.findFirstOrThrow({ where: { programmeId }, select: { id: true } })
  ).id;
  otherDepartureId = (
    await api.prisma.departure.findFirstOrThrow({
      where: { programmeId: otherProgrammeId },
      select: { id: true },
    })
  ).id;
  closedDepartureId = (
    await api.prisma.departure.findFirstOrThrow({
      where: { programmeId: slowProgrammeId },
      select: { id: true },
    })
  ).id;
});

afterEach(async () => {
  const ids = [programmeId, otherProgrammeId, slowProgrammeId];

  // A suite cleans up what it creates. Outbox rows especially: three other files learnt that the
  // hard way when confirming a payment started writing messages and their counts became a
  // function of which files had run first.
  await api.prisma.booking.deleteMany({ where: { programmeId: { in: ids } } });
  await api.prisma.waitlistEntry.deleteMany({ where: { departure: { programmeId: { in: ids } } } });
  await api.prisma.outboxMessage.deleteMany({
    where: { toEmail: { endsWith: `${run}@example.invalid` } },
  });
  await api.prisma.customer.deleteMany({ where: { email: { endsWith: `${run}@example.invalid` } } });
  await api.prisma.departure.updateMany({
    where: { id: { in: [fullDepartureId, otherDepartureId] } },
    data: { seatsSold: SEATS },
  });
});

afterAll(async () => {
  const ids = [programmeId, otherProgrammeId, slowProgrammeId].filter(Boolean);

  if (ids.length > 0) {
    // `departures` is `ON DELETE RESTRICT` from the programme, and `waitlist_entries` cascades
    // from the departure — so the entries go with their departure and the departure goes first.
    await api.prisma.departure.deleteMany({ where: { programmeId: { in: ids } } });
    await api.prisma.programme.deleteMany({ where: { id: { in: ids } } });
  }

  await api.close();
});

describe('TP-78 criterion 1: the oldest entries that fit are offered the freed seats', () => {
  it('TP-78 offers the oldest party and leaves the next one waiting', async () => {
    const first = await joinList('amira', 2, 60);
    const second = await joinList('bassem', 2, 30);
    await freeSeats(2);

    expect(await offerSeats.run(fullDepartureId, new Date())).toBe(1);

    expect(await entry(first)).toMatchObject({ status: 'offered' });
    expect(await entry(second)).toMatchObject({ status: 'waiting', offerTokenHash: null });
  });

  it('TP-78 gives the offer a deadline a day out and a token of its own', async () => {
    const id = await joinList('amira', 2, 60);
    await freeSeats(2);
    const now = new Date();

    await offerSeats.run(fullDepartureId, now);
    const offered = await entry(id);

    expect(offered.offeredAt?.getTime()).toBe(now.getTime());
    expect(offered.offerExpiresAt?.getTime()).toBe(now.getTime() + DAY_MS);
    // A 64-character hex digest, which is a SHA-256 and not a token anybody could use. The stored
    // value must not be a working link if this table ever leaks, exactly as `customer_sessions`
    // stores a session.
    expect(offered.offerTokenHash).toMatch(/^[0-9a-f]{64}$/u);
  });

  it('TP-78 writes one email, in the language they joined in, with a link that books', async () => {
    const id = await joinList('amira', 2, 60, { locale: 'ar' });
    await freeSeats(2);

    await offerSeats.run(fullDepartureId, new Date());
    const messages = await outbox();

    expect(messages).toHaveLength(1);
    // Deliberately not asserting `status: 'pending'`. A worker running beside this suite claims
    // whatever is due, so the status is a fact about what happened to be running — the same
    // lesson as `TP-92`'s dead-letter test. What this story owes is the row, its recipient and
    // its link; sending it is `TP-103`'s.
    expect(messages[0]).toMatchObject({
      template: 'seat_available',
      toEmail: email('amira'),
      locale: 'ar',
      subjectKind: 'waitlist_entry',
      subjectId: id,
    });

    const payload = messages[0]?.payload as Record<string, unknown>;

    expect(payload['seats']).toBe(2);
    expect(payload['startDate']).toBe(fullDate);
    expect(String(payload['bookUrl'])).toContain(`/book/${slug}?offer=`);
    // The one copy of the token is in the email, and it is not what the database holds.
    expect(await tokenFor('amira')).not.toBe((await entry(id)).offerTokenHash);
  });

  it('TP-78 skips a party too large for what is free and offers the one that fits', async () => {
    const tooBig = await joinList('amira', 5, 60);
    const fits = await joinList('bassem', 2, 30);
    await freeSeats(2);

    expect(await offerSeats.run(fullDepartureId, new Date())).toBe(1);

    // Skipped, not stopped: the prototype's own loop `return`s past an entry that does not fit
    // and goes on down the list. Holding two seats for a party of five until three more appear
    // would leave both parties with nothing.
    expect(await entry(tooBig)).toMatchObject({ status: 'waiting' });
    expect(await entry(fits)).toMatchObject({ status: 'offered' });
  });

  it('TP-78 promises each seat once, however many parties fit', async () => {
    const first = await joinList('amira', 2, 60);
    const second = await joinList('bassem', 2, 50);
    const third = await joinList('camilia', 2, 40);
    await freeSeats(4);

    expect(await offerSeats.run(fullDepartureId, new Date())).toBe(2);

    expect(await entry(first)).toMatchObject({ status: 'offered' });
    expect(await entry(second)).toMatchObject({ status: 'offered' });
    expect(await entry(third)).toMatchObject({ status: 'waiting' });
  });

  it('TP-78 offers nothing when no seat has come free', async () => {
    const id = await joinList('amira', 2, 60);

    expect(await offerSeats.run(fullDepartureId, new Date())).toBe(0);
    expect(await entry(id)).toMatchObject({ status: 'waiting' });
    expect(await outbox()).toHaveLength(0);
  });

  it('TP-78 passes over a date nobody could book even if it were offered', async () => {
    await api.prisma.waitlistEntry.create({
      data: {
        departureId: closedDepartureId,
        name: 'Dalia Waiting',
        email: email('dalia'),
        pax: 2,
        locale: 'en',
        status: 'waiting',
      },
    });

    // Past its cut-off, with four seats free and somebody waiting. Offering it would email a link
    // to a form that refuses them — the same reason `waitlistJoinProblem` will not let anybody
    // join a closed date (`TP-47`).
    expect(await departuresWithWaiting.run(new Date())).not.toContain(closedDepartureId);
  });
});

describe('TP-78: the offer holds the seats, which is what the email promises', () => {
  it('TP-78 shows the public a date with no room while an offer is live', async () => {
    await joinList('amira', 2, 60);
    await freeSeats(2);
    await offerSeats.run(fullDepartureId, new Date());

    const reply = await api.browser().call<{
      items: {
        date: string;
        seatsLeft: number;
        full: boolean;
        fitsGroup: boolean;
        waitlistOpen: boolean;
      }[];
    }>(`/api/v1/website/programmes/${slug}/departures?travellers=2`);

    const date = reply.body.items.find((row) => row.date === fullDate);

    // Two seats are free on the coach and none is available: they are being held for the party
    // that was offered them. "Seats held for you" is a promise the product has to keep — and the
    // date reads full to everybody else, so the next party is told to wait rather than refused
    // at the last step.
    expect(date).toMatchObject({ seatsLeft: 0, full: true, fitsGroup: false, waitlistOpen: true });
  });

  it('TP-78 does not offer the same seats to a second party on the next pass', async () => {
    const first = await joinList('amira', 2, 60);
    const second = await joinList('bassem', 2, 30);
    await freeSeats(2);

    expect(await offerSeats.run(fullDepartureId, new Date())).toBe(1);
    expect(await offerSeats.run(fullDepartureId, new Date())).toBe(0);

    expect(await entry(first)).toMatchObject({ status: 'offered' });
    expect(await entry(second)).toMatchObject({ status: 'waiting' });
  });

  it('TP-78 refuses the booking of somebody who was not offered those seats', async () => {
    await joinList('amira', 2, 60);
    await freeSeats(2);
    await offerSeats.run(fullDepartureId, new Date());

    const reply = await bookWith(api.browser());

    // The test that proves the hold is real rather than decorative: two seats on the coach, and
    // a booking with no token cannot have them.
    expect(reply.status).toBe(409);
    expect(reply.body.code).toBe('DEPARTURE_FULL');
  });
});

describe('TP-78: the link in the email', () => {
  it('TP-78 answers what the offer is, so the page can open on the right date', async () => {
    const id = await joinList('amira', 3, 60);
    await freeSeats(3);
    await offerSeats.run(fullDepartureId, new Date());

    const token = await tokenFor('amira');
    const reply = await api
      .browser()
      .call<{ programmeSlug: string; date: string; seats: number; expiresAt: string }>(
        `${WAITLIST}/offers/${token}`,
      );

    expect(reply.status).toBe(200);
    expect(reply.body).toMatchObject({ programmeSlug: slug, date: fullDate, seats: 3 });
    expect(new Date(reply.body.expiresAt).getTime()).toBe((await entry(id)).offerExpiresAt?.getTime());
  });

  it('TP-78 answers a stranger guessing exactly as it answers a spent link', async () => {
    await joinList('amira', 2, 60);
    await freeSeats(2);
    await offerSeats.run(fullDepartureId, new Date());
    const token = await tokenFor('amira');

    const booked = await bookWith(api.browser(), { offerToken: token });
    expect(booked.status).toBe(201);

    const spent = await api.browser().call<Problem>(`${WAITLIST}/offers/${token}`);
    const guessed = await api.browser().call<Problem>(`${WAITLIST}/offers/${'z'.repeat(43)}`);

    // Compared against each other, which is the only way to claim the two are indistinguishable.
    // A token is a capability, so "that one existed and is spent" is a fact worth nobody's while
    // to learn (`D55`).
    expect(spent.status).toBe(404);
    expect(guessed.status).toBe(404);
    expect(spent.body.code).toBe(guessed.body.code);
    expect(spent.body.title).toBe(guessed.body.title);
  });

  it('TP-78 says plainly when the day has passed, rather than pretending it never existed', async () => {
    const id = await joinList('amira', 2, 60);
    await freeSeats(2);
    await offerSeats.run(fullDepartureId, new Date());
    const token = await tokenFor('amira');

    await api.prisma.waitlistEntry.update({
      where: { id },
      data: { offerExpiresAt: new Date(Date.now() - 1000) },
    });

    const reply = await api.browser().call<Problem>(`${WAITLIST}/offers/${token}`);

    // Those seats really were theirs and are not any more. The page can say so and offer the
    // list again, which a 404 would leave it unable to do.
    expect(reply.status).toBe(409);
    expect(reply.body.code).toBe('OFFER_EXPIRED');
  });
});

describe('TP-78: booking the seats that were held', () => {
  it('TP-78 lets the party holding the offer take the seats kept for them', async () => {
    const id = await joinList('amira', 2, 60);
    await freeSeats(2);
    await offerSeats.run(fullDepartureId, new Date());
    const token = await tokenFor('amira');

    const reply = await bookWith(api.browser(), { offerToken: token });

    expect(reply.status).toBe(201);
    // `booked`, and the token cleared: the link has done its one job and must not do it twice.
    expect(await entry(id)).toMatchObject({ status: 'booked', offerTokenHash: null });
    expect((await api.prisma.departure.findUniqueOrThrow({ where: { id: fullDepartureId } })).seatsSold).toBe(
      SEATS,
    );
  });

  it('TP-78 refuses a link carried onto another date', async () => {
    await joinList('amira', 2, 60);
    await freeSeats(2);
    await offerSeats.run(fullDepartureId, new Date());
    const token = await tokenFor('amira');

    await api.prisma.departure.update({
      where: { id: otherDepartureId },
      data: { seatsSold: SEATS - 2 },
    });

    const reply = await bookWith(api.browser(), {
      programme: otherSlug,
      date: otherDate,
      offerToken: token,
    });

    expect(reply.status).toBe(422);
    expect(reply.body.details?.fields?.[0]).toMatchObject({
      path: 'offerToken',
      reason: 'wrong_departure',
    });
  });

  it('TP-78 refuses a token that names no open offer', async () => {
    await freeSeats(2);

    const reply = await bookWith(api.browser(), { offerToken: 'z'.repeat(43) });

    expect(reply.status).toBe(404);
  });

  it('TP-78 books the ordinary way when no offer is involved', async () => {
    await freeSeats(2);

    // The offer is the exception, not the rule: a visitor who was never offered anything sends no
    // token and must not be made to.
    const reply = await bookWith(api.browser());

    expect(reply.status).toBe(201);
  });
});

describe('TP-78 criterion 2: an offer nobody uses expires and the next person is offered', () => {
  it('TP-78 lapses the dead offer and offers the next party in the same pass', async () => {
    const first = await joinList('amira', 2, 60);
    const second = await joinList('bassem', 2, 30);
    await freeSeats(2);

    await offerSeats.run(fullDepartureId, new Date());
    await api.prisma.waitlistEntry.update({
      where: { id: first },
      data: { offerExpiresAt: new Date(Date.now() - 1000) },
    });

    await job.run();

    // The order is the criterion. Offering before lapsing would find the seats still held by the
    // dead offer and leave the whole list stuck behind somebody who never replied.
    expect(await entry(first)).toMatchObject({ status: 'expired', offerTokenHash: null });
    expect(await entry(second)).toMatchObject({ status: 'offered' });
  });

  it('TP-78 does not put a lapsed party back at the front of the queue', async () => {
    const id = await joinList('amira', 2, 60);
    await freeSeats(2);
    await offerSeats.run(fullDepartureId, new Date());
    await api.prisma.waitlistEntry.update({
      where: { id },
      data: { offerExpiresAt: new Date(Date.now() - 1000) },
    });

    await job.run();
    await job.run();

    // `expired` and not back to `waiting`. They had their day, and reviving them would offer the
    // same party the same seats for ever while everybody behind them waited — and `TP-47` already
    // lets them ask again from the site whenever they like.
    expect(await entry(id)).toMatchObject({ status: 'expired' });
    expect(await outbox()).toHaveLength(1);
  });

  it('TP-78 stops holding seats the moment an offer lapses, even before the sweep', async () => {
    const id = await joinList('amira', 2, 60);
    await freeSeats(2);
    await offerSeats.run(fullDepartureId, new Date());
    await api.prisma.waitlistEntry.update({
      where: { id },
      data: { offerExpiresAt: new Date(Date.now() - 1000) },
    });

    const reply = await api
      .browser()
      .call<{ items: { date: string; seatsLeft: number }[] }>(
        `/api/v1/website/programmes/${slug}/departures?travellers=2`,
      );

    // `seatsLeft` reads the clock, not the status, so a seat is back on sale the instant the day
    // turns. The sweep is what passes it to the next party; it is not what frees it.
    expect(reply.body.items.find((row) => row.date === fullDate)?.seatsLeft).toBe(2);
  });
});
