import { afterAll, afterEach, beforeAll, describe, expect, it } from 'vitest';

import { ExpireQuotesJob } from '../../src/modules/pricing/jobs/expire-quotes.job.js';
import { agreeQuote } from '../setup/quote.js';
import { startApi, type Browser, type TestApi } from '../setup/test-app.js';

/**
 * The server-side quote store (`D31 §1`, `TP-369`).
 *
 * `D7` already stops the browser sending a total, which stops tampering and nothing else. This is
 * the other half: the price moving between the quote a visitor read and the moment they pay. A
 * deal ends, a season boundary is crossed, a departure's own price is edited — and without a row
 * saying what they were shown, the booking endpoint prices today and calls that agreed.
 *
 * It needs a database because every claim is about rows and about money: that the quote was
 * written down, that it is honoured, that a price which moved is **refused rather than charged**,
 * and that the booking ends up at the agreed figure and not at either guess.
 *
 * Builds its own programme. An integration test may not read a seeded row: CI migrates an empty
 * database and never seeds it.
 */

const QUOTES = '/api/v1/website/quotes';
const BOOKINGS = '/api/v1/website/bookings';

const run = Date.now().toString(36);
const slug = `tp369-trip-${run}`;
const otherSlug = `tp369-other-${run}`;
const email = (name: string): string => `tp369.${name}.${run}@example.invalid`;

const SEATS = 8;
const TRIP_DAYS = 3;
const BASE_MINOR = 10_000;
const DEPOSIT_PCT = 20;
const DAY_MS = 86_400_000;

let api: TestApi;
let programmeId: string;
let otherProgrammeId: string;
let departureDate: string;

const made: string[] = [];

const key = (): string => `tp369-${run}-${Math.random().toString(36).slice(2)}-0000`;
const leadPhone = `010${String(Date.now()).slice(-8)}`;

interface Stored {
  quoteId: string;
  expiresAt: string;
  quote: { totalMinor: number; currency: string; adults: number; children: number };
}

interface Created {
  ref: string;
  status: string;
  totalMinor: number;
  depositMinor: number;
}

interface Problem {
  code: string;
  status: number;
  title: string;
  details?: Record<string, unknown>;
}

const bookingBody = (over: Record<string, unknown> = {}): Record<string, unknown> => ({
  programme: slug,
  date: departureDate,
  adults: 2,
  children: 0,
  infants: 0,
  singleRooms: 0,
  addons: [],
  lead: { fullName: 'Sarah Whitfield', email: email('sarah'), phone: leadPhone },
  travellers: [
    { fullName: 'Sarah Whitfield', ageGroup: 'adult' },
    { fullName: 'Mark Whitfield', ageGroup: 'adult' },
  ],
  ...over,
});

const quote = (
  browser: Browser,
  payload: Record<string, unknown>,
): Promise<{ status: number; body: Stored & Problem }> =>
  browser
    .call<Stored & Problem>(QUOTES, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(payload),
    })
    .then((reply) => ({ status: reply.status, body: reply.body }));

const book = async (
  browser: Browser,
  payload: Record<string, unknown>,
): Promise<{ status: number; body: Created & Problem }> => {
  const reply = await browser.call<Created & Problem>(BOOKINGS, {
    method: 'POST',
    headers: { 'content-type': 'application/json', 'idempotency-key': key() },
    body: JSON.stringify(payload),
  });

  if (reply.status === 201) made.push(reply.body.ref);

  return { status: reply.status, body: reply.body };
};

/** Moves a stored quote's expiry into the past, which is the one thing a test cannot do by waiting. */
const lapse = (quoteId: string): Promise<unknown> =>
  api.prisma.storedQuote.update({
    where: { id: quoteId },
    data: { expiresAt: new Date(Date.now() - 60_000) },
  });

/** Changes what the trip costs, the way an admin editing a price does. */
const reprice = (programmeId: string, basePriceMinor: number): Promise<unknown> =>
  api.prisma.programme.update({ where: { id: programmeId }, data: { basePriceMinor } });

beforeAll(async () => {
  api = await startApi();

  const type = await api.prisma.programmeType.upsert({
    where: { code: 'package' },
    update: {},
    create: { code: 'package', name: { en: 'Package', ar: 'باقة' } },
  });

  const day = new Date(Date.now() + 25 * DAY_MS);
  const startDate = new Date(Date.UTC(day.getUTCFullYear(), day.getUTCMonth(), day.getUTCDate()));
  departureDate = startDate.toISOString().slice(0, 10);

  const trip = (tripSlug: string): Parameters<typeof api.prisma.programme.create>[0]['data'] => ({
    slug: tripSlug,
    typeId: type.id,
    status: 'published',
    title: { en: 'A trip that exists only for this test', ar: 'رحلة للاختبار' },
    days: TRIP_DAYS,
    nights: TRIP_DAYS - 1,
    basePriceMinor: BASE_MINOR,
    currency: 'USD',
    depositPct: DEPOSIT_PCT,
    policy: { freeH: 48 },
    schedule: {
      create: {
        mode: 'dates',
        seatsPerDeparture: SEATS,
        cutoffHours: 12,
        minPax: 1,
        maxPax: SEATS,
        holdHours: 24,
      },
    },
    departures: { create: { startDate, seats: SEATS, seatsSold: 0 } },
  });

  const programme = await api.prisma.programme.create({ data: trip(slug), select: { id: true } });
  programmeId = programme.id;

  // A second trip, so "a quote for another programme" can be tested with a real quote rather
  // than an invented id — the two refusals are different and only a real one proves it.
  const other = await api.prisma.programme.create({ data: trip(otherSlug), select: { id: true } });
  otherProgrammeId = other.id;
});

afterEach(async () => {
  if (made.length > 0) {
    await api.prisma.booking.deleteMany({ where: { ref: { in: made } } });
    made.length = 0;
  }

  await api.prisma.customer.deleteMany({ where: { email: { endsWith: `${run}@example.invalid` } } });
  await api.prisma.customer.deleteMany({ where: { phone: { startsWith: `+20${leadPhone.slice(1, -1)}` } } });
  await api.prisma.departure.updateMany({ where: { programmeId }, data: { seatsSold: 0 } });
  await api.prisma.idempotencyKey.deleteMany({ where: { idemKey: { contains: run } } });
  await api.prisma.storedQuote.deleteMany({
    where: { programmeId: { in: [programmeId, otherProgrammeId] } },
  });
  // Every case that moves the price puts it back, so the next one starts from the same figure.
  await reprice(programmeId, BASE_MINOR);
});

afterAll(async () => {
  // Order matters and the comment is worth more than the code: `stored_quotes` cascades from the
  // programme, but `bookings` and `departures` are `ON DELETE RESTRICT` — a programme with either
  // still attached refuses to go, and the failure arrives in `afterAll` where it looks like a
  // broken test rather than a leftover row.
  const ids = [programmeId, otherProgrammeId].filter(Boolean);

  if (ids.length > 0) {
    await api.prisma.booking.deleteMany({ where: { programmeId: { in: ids } } });
    await api.prisma.departure.deleteMany({ where: { programmeId: { in: ids } } });
    await api.prisma.programme.deleteMany({ where: { id: { in: ids } } });
  }

  await api.prisma.customer.deleteMany({ where: { email: { endsWith: `${run}@example.invalid` } } });
  await api.close();
});

describe('TP-369 storing a quote', () => {
  it('TP-369 answers with an id, an expiry and the price', async () => {
    const reply = await quote(api.browser(), { programme: slug, date: departureDate, adults: 2 });

    expect(reply.status).toBe(201);
    expect(reply.body.quoteId).toMatch(/^[0-9a-f-]{36}$/);
    expect(reply.body.quote.totalMinor).toBe(BASE_MINOR * 2);
    expect(reply.body.quote.currency).toBe('USD');

    // Thirty minutes, and the row says so — the expiry the booking is checked against is this
    // one, not a window the endpoint recomputes later from its own clock.
    const expires = Date.parse(reply.body.expiresAt);
    expect(expires - Date.now()).toBeGreaterThan(28 * 60_000);
    expect(expires - Date.now()).toBeLessThanOrEqual(30 * 60_000);
  });

  it('TP-369 writes the row, with what was asked and what it came to', async () => {
    const reply = await quote(api.browser(), {
      programme: slug,
      date: departureDate,
      adults: 2,
      children: 1,
    });

    const stored = await api.prisma.storedQuote.findUniqueOrThrow({
      where: { id: reply.body.quoteId },
      select: { programmeId: true, startDate: true, request: true, totalMinor: true, currency: true },
    });

    expect(stored.programmeId).toBe(programmeId);
    expect(stored.startDate?.toISOString().slice(0, 10)).toBe(departureDate);
    expect(stored.totalMinor).toBe(BASE_MINOR * 2);
    expect(stored.currency).toBe('USD');

    // Stored **as asked**, not as priced. `quote.children` is the charged count, which is 0 on a
    // programme with no child rule (`D43`) — saving that would make this look like a quote for
    // two and the booking for three would never match it.
    expect(stored.request).toMatchObject({ adults: 2, children: 1 });
    expect(reply.body.quote.children).toBe(0);
  });

  it('TP-369 refuses to quote a programme nobody can see', async () => {
    const reply = await quote(api.browser(), { programme: 'no-such-programme', date: null, adults: 1 });

    expect(reply.status).toBe(404);
    expect(reply.body.code).toBe('NOT_FOUND');
  });

  it('TP-369 takes no price from the caller', async () => {
    const reply = await quote(api.browser(), {
      programme: slug,
      date: departureDate,
      adults: 2,
      totalMinor: 1,
      depositMinor: 1,
    });

    // The extra fields are ignored, not honoured: the price is the programme's (`D7`).
    expect(reply.status).toBe(201);
    expect(reply.body.quote.totalMinor).toBe(BASE_MINOR * 2);
  });
});

describe('TP-369 booking against a stored quote', () => {
  it('TP-369 books at the agreed price', async () => {
    const browser = api.browser();
    const agreed = await agreeQuote(browser, bookingBody());
    const reply = await book(browser, { ...bookingBody(), quoteId: agreed.quoteId });

    expect(reply.status).toBe(201);
    expect(reply.body.totalMinor).toBe(agreed.quote.totalMinor);
  });

  it('TP-369 refuses a booking with no quote at all', async () => {
    const reply = await book(api.browser(), bookingBody());

    expect(reply.status).toBe(422);
    expect(reply.body.code).toBe('VALIDATION_FAILED');
  });

  it('TP-369 refuses a quote id nothing issued', async () => {
    const reply = await book(api.browser(), {
      ...bookingBody(),
      quoteId: '00000000-0000-7000-8000-000000000000',
    });

    expect(reply.status).toBe(404);
    expect(reply.body.code).toBe('NOT_FOUND');
  });

  // A real quote, for a real trip, that is not *this* trip. Saying which programme it belongs to
  // would answer a question nobody asking honestly needs answered, so it is the same refusal as
  // an id that never existed.
  it("TP-369 refuses another programme's quote", async () => {
    const browser = api.browser();
    const elsewhere = await agreeQuote(browser, { ...bookingBody(), programme: otherSlug });

    const reply = await book(browser, { ...bookingBody(), quoteId: elsewhere.quoteId });

    expect(reply.status).toBe(404);
    expect(reply.body.code).toBe('NOT_FOUND');
  });

  it('TP-369 holds no seats for a booking it refuses', async () => {
    await book(api.browser(), { ...bookingBody(), quoteId: '00000000-0000-7000-8000-000000000000' });

    const departure = await api.prisma.departure.findFirstOrThrow({
      where: { programmeId },
      select: { seatsSold: true },
    });

    expect(departure.seatsSold).toBe(0);
  });
});

describe('TP-369 a quote that has run out', () => {
  it('TP-369 refuses it, and says so rather than 404', async () => {
    const browser = api.browser();
    const agreed = await agreeQuote(browser, bookingBody());
    await lapse(agreed.quoteId);

    const reply = await book(browser, { ...bookingBody(), quoteId: agreed.quoteId });

    expect(reply.status).toBe(409);
    expect(reply.body.code).toBe('QUOTE_EXPIRED');
  });

  // `D31 §1` says a difference is returned to accept. Accepting is booking again against the
  // quote the refusal hands back, and the refusal is useless without one.
  it('TP-369 hands back a fresh quote that books', async () => {
    const browser = api.browser();
    const agreed = await agreeQuote(browser, bookingBody());
    await lapse(agreed.quoteId);

    const refused = await book(browser, { ...bookingBody(), quoteId: agreed.quoteId });
    const fresh = refused.body.details?.quoteId as string;

    expect(fresh).toMatch(/^[0-9a-f-]{36}$/);
    expect(fresh).not.toBe(agreed.quoteId);

    const retry = await book(browser, { ...bookingBody(), quoteId: fresh });
    expect(retry.status).toBe(201);
  });

  it('TP-369 keeps the expired row, so it is an expiry and not a mystery', async () => {
    const browser = api.browser();
    const agreed = await agreeQuote(browser, bookingBody());
    await lapse(agreed.quoteId);
    await book(browser, { ...bookingBody(), quoteId: agreed.quoteId });

    expect(await api.prisma.storedQuote.count({ where: { id: agreed.quoteId } })).toBe(1);
  });
});

describe('TP-369 a price that moved', () => {
  it('TP-369 refuses the booking instead of charging the new figure', async () => {
    const browser = api.browser();
    const agreed = await agreeQuote(browser, bookingBody());

    await reprice(programmeId, BASE_MINOR * 2);

    const reply = await book(browser, { ...bookingBody(), quoteId: agreed.quoteId });

    expect(reply.status).toBe(409);
    expect(reply.body.code).toBe('QUOTE_CHANGED');
    expect(await api.prisma.booking.count({ where: { programmeId } })).toBe(0);
  });

  it('TP-369 returns both totals and the difference', async () => {
    const browser = api.browser();
    const agreed = await agreeQuote(browser, bookingBody());

    await reprice(programmeId, BASE_MINOR * 2);

    const reply = await book(browser, { ...bookingBody(), quoteId: agreed.quoteId });

    expect(reply.body.details?.quotedTotalMinor).toBe(BASE_MINOR * 2);
    expect(reply.body.details?.totalMinor).toBe(BASE_MINOR * 4);
    expect(reply.body.details?.differenceMinor).toBe(BASE_MINOR * 2);
    expect(reply.body.details?.currency).toBe('USD');
  });

  // A price that **fell** is refused too, and that is deliberate. Charging less than was agreed
  // is still charging a figure nobody agreed to, and the traveller who is told the trip got
  // cheaper will take the new quote gladly — while one who is quietly charged less has still
  // been handled by a system that does not do what it says.
  it('TP-369 refuses a price that fell, not only one that rose', async () => {
    const browser = api.browser();
    const agreed = await agreeQuote(browser, bookingBody());

    await reprice(programmeId, BASE_MINOR / 2);

    const reply = await book(browser, { ...bookingBody(), quoteId: agreed.quoteId });

    expect(reply.body.code).toBe('QUOTE_CHANGED');
    expect(reply.body.details?.differenceMinor).toBe(-BASE_MINOR);
  });

  it('TP-369 hands back a fresh quote at the new price, which books', async () => {
    const browser = api.browser();
    const agreed = await agreeQuote(browser, bookingBody());

    await reprice(programmeId, BASE_MINOR * 2);

    const refused = await book(browser, { ...bookingBody(), quoteId: agreed.quoteId });
    const fresh = refused.body.details?.quoteId as string;

    const retry = await book(browser, { ...bookingBody(), quoteId: fresh });

    expect(retry.status).toBe(201);
    expect(retry.body.totalMinor).toBe(BASE_MINOR * 4);
  });

  it('TP-369 holds no seats for the booking it refused', async () => {
    const browser = api.browser();
    const agreed = await agreeQuote(browser, bookingBody());

    await reprice(programmeId, BASE_MINOR * 2);
    await book(browser, { ...bookingBody(), quoteId: agreed.quoteId });

    const departure = await api.prisma.departure.findFirstOrThrow({
      where: { programmeId },
      select: { seatsSold: true },
    });

    expect(departure.seatsSold).toBe(0);
  });
});

describe('TP-369 a quote for something else', () => {
  // This is what makes the price comparison mean anything. Without it, a visitor who changed
  // their party after quoting would be told "the price has changed" — true, and useless, because
  // what changed is the booking.
  it.each([
    [
      'adults',
      {
        adults: 3,
        travellers: [
          { fullName: 'Sarah Whitfield', ageGroup: 'adult' },
          { fullName: 'Mark Whitfield', ageGroup: 'adult' },
          { fullName: 'Nour Whitfield', ageGroup: 'adult' },
        ],
      },
    ],
    ['singleRooms', { singleRooms: 1 }],
    [
      'infants',
      {
        infants: 1,
        travellers: [
          { fullName: 'Sarah Whitfield', ageGroup: 'adult' },
          { fullName: 'Mark Whitfield', ageGroup: 'adult' },
          { fullName: 'Baby Whitfield', ageGroup: 'infant' },
        ],
      },
    ],
  ] as const)('TP-369 refuses a booking that changed %s after quoting', async (field, change) => {
    const browser = api.browser();
    const agreed = await agreeQuote(browser, bookingBody());

    const reply = await book(browser, { ...bookingBody(change), quoteId: agreed.quoteId });

    expect(reply.status).toBe(422);
    expect(reply.body.code).toBe('VALIDATION_FAILED');
    // The field itself is the path, so a form marks the control the visitor changed (`D51`).
    expect(reply.body.details?.fields).toMatchObject([{ path: field, reason: 'does_not_match_quote' }]);
  });

  it('TP-369 says it is the wrong quote, not that the price moved', async () => {
    const browser = api.browser();
    const agreed = await agreeQuote(browser, bookingBody());

    const reply = await book(browser, {
      ...bookingBody({ singleRooms: 1 }),
      quoteId: agreed.quoteId,
    });

    // The two failures want different words. This one is "you are asking for something else";
    // `QUOTE_CHANGED` is "the price of what you asked for has moved".
    expect(reply.body.code).not.toBe('QUOTE_CHANGED');
  });
});

describe('TP-369 the sweep', () => {
  it('TP-369 deletes a quote more than a week old and keeps a recent one', async () => {
    const browser = api.browser();
    const old = await agreeQuote(browser, bookingBody());
    const recent = await agreeQuote(browser, { ...bookingBody(), singleRooms: 1 });

    await api.prisma.storedQuote.update({
      where: { id: old.quoteId },
      data: { createdAt: new Date(Date.now() - 8 * DAY_MS) },
    });

    await api.get(ExpireQuotesJob).run();

    expect(await api.prisma.storedQuote.count({ where: { id: old.quoteId } })).toBe(0);
    expect(await api.prisma.storedQuote.count({ where: { id: recent.quoteId } })).toBe(1);
  });

  // The sweep keeps a quote for a week while it is honoured for half an hour, so an expired
  // quote stays readable and answers `QUOTE_EXPIRED` rather than becoming a 404 minutes later.
  it('TP-369 keeps an expired quote that is still young', async () => {
    const browser = api.browser();
    const agreed = await agreeQuote(browser, bookingBody());
    await lapse(agreed.quoteId);

    await api.get(ExpireQuotesJob).run();

    expect(await api.prisma.storedQuote.count({ where: { id: agreed.quoteId } })).toBe(1);
  });
});
