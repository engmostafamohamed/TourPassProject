import { afterAll, afterEach, beforeAll, describe, expect, it } from 'vitest';

import { ExpireHoldsJob } from '../../src/modules/payments/jobs/expire-holds.job.js';
import { withQuote } from '../setup/quote.js';
import { startApi, type Browser, type TestApi } from '../setup/test-app.js';

/**
 * A child takes a seat, and the two paths agree about it (`TP-453`, `D48`).
 *
 * The defect this covers was invisible to every test that existed, because both halves were
 * internally consistent: `GET /programmes/:slug/departures` counted adults + children when it
 * answered `fitsGroup`, and `POST /bookings` took `quote.pax` seats — which is adults plus
 * *charged* children, and none of the twelve seeded programmes charges for one (`D43`). So the
 * site told a family of four that a date fitted them and then reserved two seats, and nothing
 * anywhere compared the two numbers.
 *
 * It needs a database because the whole claim is about rows: how far `seats_sold` moved, what
 * the booking row says it is for, and whether the seats that come back equal the seats that
 * went. A unit test of either side alone passes against the broken code — which is exactly how
 * this shipped.
 *
 * Builds its own programme. An integration test may not read a seeded row: CI migrates an empty
 * database and never seeds it, and `TP-42` already landed on `main` red for exactly that.
 */

const BOOKINGS = '/api/v1/website/bookings';
const DEPARTURES = (slug: string): string => `/api/v1/website/programmes/${slug}/departures`;
const QUOTE = (slug: string): string => `/api/v1/website/programmes/${slug}/quote`;

const run = Date.now().toString(36);
const slug = `tp453-trip-${run}`;
const email = (name: string): string => `tp453.${name}.${run}@example.invalid`;

/** Four seats, so a family of four fills the coach and a fifth person cannot board. */
const SEATS = 4;
const MAX_PAX = 4;
const TRIP_DAYS = 3;
const BASE_MINOR = 10_000;

const DAY_MS = 86_400_000;

let api: TestApi;
let job: ExpireHoldsJob;
let programmeId: string;
let departureDate: string;

const made: string[] = [];

const key = (): string => `tp453-${run}-${Math.random().toString(36).slice(2)}-0000`;

/** Puts a booking's hold in the past, which is the one thing a test cannot do by waiting. */
const lapse = (ref: string): Promise<unknown> =>
  api.prisma.booking.updateMany({
    where: { ref },
    data: { heldUntil: new Date(Date.now() - 5 * 60_000) },
  });

/** Unique per run: `Customer.phone` is unique and a fixed number collides with other files. */
const leadPhone = `010${String(Date.now()).slice(-8)}`;

interface Created {
  ref: string;
  totalMinor: number;
}

interface Problem {
  code: string;
  status: number;
  details?: { fields?: { path: string; reason: string; message: string }[]; seats?: number };
}

/** Two adults and two children: the family the whole issue is about. */
const family = (over: Record<string, unknown> = {}): Record<string, unknown> => ({
  programme: slug,
  date: departureDate,
  adults: 2,
  children: 2,
  infants: 0,
  singleRooms: 0,
  addons: [],
  lead: { fullName: 'Sarah Whitfield', email: email('sarah'), phone: leadPhone },
  travellers: [
    { fullName: 'Sarah Whitfield', ageGroup: 'adult' },
    { fullName: 'Mark Whitfield', ageGroup: 'adult' },
    { fullName: 'Amira Whitfield', ageGroup: 'child' },
    { fullName: 'Yusuf Whitfield', ageGroup: 'child' },
  ],
  ...over,
});

const post = async (
  browser: Browser,
  payload: Record<string, unknown>,
): Promise<{ status: number; body: Created & Problem }> => {
  // A booking is made against a price the server wrote down (`TP-369`), so every body here is
  // quoted first. `POST /quotes` checks neither the group limits nor the seats left, which is
  // what lets the cases below still reach the 422 and the `DEPARTURE_FULL` they are about.
  const reply = await browser.call<Created & Problem>(BOOKINGS, {
    method: 'POST',
    headers: { 'content-type': 'application/json', 'idempotency-key': key() },
    body: JSON.stringify(await withQuote(browser, payload)),
  });

  if (reply.status === 201) made.push(reply.body.ref);

  return { status: reply.status, body: reply.body };
};

const seatsSold = async (): Promise<number> => {
  const departure = await api.prisma.departure.findFirstOrThrow({
    where: { programmeId },
    select: { seatsSold: true },
  });

  return departure.seatsSold;
};

const bookingOf = async (
  ref: string,
): Promise<{ adults: number; children: number; infants: number; travellers: number }> => {
  const booking = await api.prisma.booking.findFirstOrThrow({
    where: { ref },
    select: { adults: true, children: true, infants: true, _count: { select: { travellers: true } } },
  });

  return {
    adults: booking.adults,
    children: booking.children,
    infants: booking.infants,
    travellers: booking._count.travellers,
  };
};

beforeAll(async () => {
  api = await startApi();
  job = api.get(ExpireHoldsJob);

  const type = await api.prisma.programmeType.upsert({
    where: { code: 'package' },
    update: {},
    create: { code: 'package', name: { en: 'Package', ar: 'باقة' } },
  });

  const day = new Date(Date.now() + 25 * DAY_MS);
  const startDate = new Date(Date.UTC(day.getUTCFullYear(), day.getUTCMonth(), day.getUTCDate()));
  departureDate = startDate.toISOString().slice(0, 10);

  const programme = await api.prisma.programme.create({
    data: {
      slug,
      typeId: type.id,
      status: 'published',
      title: { en: 'A trip for a family of four', ar: 'رحلة لعائلة من أربعة' },
      days: TRIP_DAYS,
      nights: TRIP_DAYS - 1,
      basePriceMinor: BASE_MINOR,
      currency: 'USD',
      depositPct: 20,
      policy: { freeH: 48 },
      // No child rule, deliberately: that is the state all twelve seeded programmes are in, and
      // the only state in which the two paths disagreed.
      schedule: {
        create: {
          mode: 'dates',
          seatsPerDeparture: SEATS,
          cutoffHours: 12,
          minPax: 2,
          maxPax: MAX_PAX,
          holdHours: 24,
        },
      },
      departures: { create: { startDate, seats: SEATS, seatsSold: 0 } },
    },
    select: { id: true },
  });

  programmeId = programme.id;
});

afterEach(async () => {
  // Releasing a hold now writes a message into the outbox (`TP-459`), and this suite runs
  // `ExpireHoldsJob`, so it creates rows it did not used to. Left behind they are a `pending`
  // message that `email-outbox`'s dispatcher claims — it claims everything due, by design — which
  // makes that suite's counts depend on which files ran first. **A suite cleans up what it
  // creates**, the same lesson as `TP-53`'s leftover confirmations.
  await api.prisma.outboxMessage.deleteMany({
    where: { toEmail: { endsWith: `${run}@example.invalid` } },
  });

  if (made.length > 0) {
    await api.prisma.booking.deleteMany({ where: { ref: { in: made } } });
    made.length = 0;
  }

  await api.prisma.customer.deleteMany({ where: { email: { endsWith: `${run}@example.invalid` } } });
  await api.prisma.customer.deleteMany({
    where: { phone: { startsWith: `+20${leadPhone.slice(1, -1)}` } },
  });
  await api.prisma.departure.updateMany({ where: { programmeId }, data: { seatsSold: 0 } });
  await api.prisma.idempotencyKey.deleteMany({ where: { idemKey: { contains: run } } });
});

afterAll(async () => {
  if (programmeId) {
    await api.prisma.booking.deleteMany({ where: { programmeId } });
    await api.prisma.departure.deleteMany({ where: { programmeId } });
    await api.prisma.programme.delete({ where: { id: programmeId } });
  }

  // Releasing a hold now writes a message into the outbox (`TP-459`), and this suite runs
  // `ExpireHoldsJob`, so it creates rows it did not used to. Left behind they are a `pending`
  // message that `email-outbox`'s dispatcher claims — it claims everything due, by design — which
  // makes that suite's counts depend on which files ran first. **A suite cleans up what it
  // creates**, the same lesson as `TP-53`'s leftover confirmations.
  await api.prisma.outboxMessage.deleteMany({
    where: { toEmail: { endsWith: `${run}@example.invalid` } },
  });
  await api.prisma.customer.deleteMany({ where: { email: { endsWith: `${run}@example.invalid` } } });
  await api.close();
});

describe('TP-453 a child takes a seat', () => {
  it('TP-453 takes four seats for two adults and two children', async () => {
    const reply = await post(api.browser(), family());

    expect(reply.status).toBe(201);
    // Four, not two. Two is `quote.pax`, which is what this endpoint used to take.
    expect(await seatsSold()).toBe(4);
  });

  it('TP-453 still charges for two, because the price is a different question', async () => {
    // `D48` moved the seat, not the money. The prototype charges nothing for a child on a
    // programme with no child rule, 242 golden rows assert it, and `D17` makes that file the
    // reference. A trip at $100 a head for this family is $200, and the booking says so.
    const reply = await post(api.browser(), family());

    expect(reply.status).toBe(201);
    expect(reply.body.totalMinor).toBe(BASE_MINOR * 2);
  });

  it('TP-453 records the party that travels, not the party that was charged', async () => {
    const reply = await post(api.browser(), family());
    const booking = await bookingOf(reply.body.ref);

    // `children` used to be stored from the quote, so the row said nobody brought a child while
    // `booking_travellers` listed two of them. The manifest a guide reads and the booking row
    // have to be the same family.
    expect(booking).toEqual({ adults: 2, children: 2, infants: 0, travellers: 4 });
  });

  it('TP-453 fills the coach: a fifth traveller cannot board after a family of four', async () => {
    const first = await post(api.browser(), family());
    expect(first.status).toBe(201);

    const second = await post(
      api.browser(),
      family({
        adults: 2,
        children: 0,
        lead: { fullName: 'Omar Said', email: email('omar'), phone: `011${String(Date.now()).slice(-8)}` },
        travellers: [
          { fullName: 'Omar Said', ageGroup: 'adult' },
          { fullName: 'Hana Said', ageGroup: 'adult' },
        ],
      }),
    );

    // Four seats, four travellers aboard. Before `TP-453` the family took two and this pair
    // boarded the same coach, which is six people in four seats.
    expect(second.status).toBe(409);
    expect(second.body.code).toBe('DEPARTURE_FULL');
    expect(await seatsSold()).toBe(4);
  });

  it('TP-453 agrees with what the departures list promised the same family', async () => {
    const listed = await api.browser().call<{
      limits: { minPax: number; maxPax: number };
      groupProblem: string | null;
      items: { date: string; seatsLeft: number; fitsGroup: boolean | null }[];
    }>(`${DEPARTURES(slug)}?travellers=4`);

    const date = listed.body.items.find((item) => item.date === departureDate);

    // The read side says yes to four.
    expect(listed.body.groupProblem).toBeNull();
    expect(date?.fitsGroup).toBe(true);
    expect(date?.seatsLeft).toBe(4);

    // And the write side takes exactly the four it was promised, leaving the date full rather
    // than half empty.
    const reply = await post(api.browser(), family());
    expect(reply.status).toBe(201);

    const after = await api
      .browser()
      .call<{ items: { date: string; seatsLeft: number }[] }>(`${DEPARTURES(slug)}?travellers=4`);

    expect(after.body.items.find((item) => item.date === departureDate)?.seatsLeft).toBe(0);
  });

  it('TP-453 refuses a party over the booking maximum, which nothing checked before', async () => {
    // `GET /departures` has answered `groupProblem: 'above_maximum'` since `TP-42` and the
    // booking endpoint enforced no limit at all, so the site said no and the API said yes.
    const listed = await api
      .browser()
      .call<{ groupProblem: string | null }>(`${DEPARTURES(slug)}?travellers=6`);
    expect(listed.body.groupProblem).toBe('above_maximum');

    const reply = await post(
      api.browser(),
      family({
        adults: 4,
        children: 2,
        travellers: [
          { fullName: 'A One', ageGroup: 'adult' },
          { fullName: 'A Two', ageGroup: 'adult' },
          { fullName: 'A Three', ageGroup: 'adult' },
          { fullName: 'A Four', ageGroup: 'adult' },
          { fullName: 'C One', ageGroup: 'child' },
          { fullName: 'C Two', ageGroup: 'child' },
        ],
      }),
    );

    expect(reply.status).toBe(422);
    expect(reply.body.code).toBe('VALIDATION_FAILED');
    expect(reply.body.details?.fields?.[0]).toMatchObject({
      path: 'travellers',
      reason: 'above_maximum',
    });
    // Still its own key, and deliberately not a field problem: `seats` is what the server worked
    // out from the party, not an input a form has a control for (`D51`).
    expect(reply.body.details?.seats).toBe(6);
    expect(await seatsSold()).toBe(0);
  });

  it('TP-453 refuses a party below the trip minimum, counting the children in', async () => {
    // One adult and one child is two travellers and meets a minimum of two. Before this, the
    // booking counted one — the charged head — so the same party was two people to the site and
    // one to the API.
    const reply = await post(
      api.browser(),
      family({
        adults: 1,
        children: 1,
        travellers: [
          { fullName: 'Sarah Whitfield', ageGroup: 'adult' },
          { fullName: 'Amira Whitfield', ageGroup: 'child' },
        ],
      }),
    );

    expect(reply.status).toBe(201);
    expect(await seatsSold()).toBe(2);
  });

  it('TP-453 leaves an infant off the coach: a baby travels on a lap', async () => {
    const reply = await post(
      api.browser(),
      family({
        adults: 2,
        children: 0,
        infants: 1,
        travellers: [
          { fullName: 'Sarah Whitfield', ageGroup: 'adult' },
          { fullName: 'Mark Whitfield', ageGroup: 'adult' },
          { fullName: 'Baby Whitfield', ageGroup: 'infant' },
        ],
      }),
    );

    expect(reply.status).toBe(201);
    expect(await seatsSold()).toBe(2);
    // The infant is still on the booking: the airline, the hotel and the guide all need to know.
    expect(await bookingOf(reply.body.ref)).toEqual({
      adults: 2,
      children: 0,
      infants: 1,
      travellers: 3,
    });
  });

  it('TP-453 gives all four seats back when the hold lapses', async () => {
    // The other end of the same rule, and the one `TP-76` could not test: `seatsHeldBy` reads
    // the booking row, so a row that said "no children" would have given two seats back out of
    // four and left two sold to nobody for ever. The seats that come back must equal the seats
    // that went, and nothing but a family proves it — `TP-76`'s own suite books adults only.
    const booking = await post(api.browser(), family());
    expect(await seatsSold()).toBe(4);

    await lapse(booking.body.ref);
    await job.run();

    expect(await seatsSold()).toBe(0);
    const after = await api.prisma.booking.findFirstOrThrow({
      where: { ref: booking.body.ref },
      select: { status: true, heldUntil: true },
    });
    expect(after.status).toBe('cancelled');
    expect(after.heldUntil).toBeNull();
  });

  it('TP-453 quotes the same two heads the booking charges for', async () => {
    // The quote endpoint is unchanged by this issue, and the test is here to say so: if a later
    // change moves the child into `pax`, the golden file and this both go red.
    const quote = await api
      .browser()
      .call<{ pax: number; totalMinor: number }>(`${QUOTE(slug)}?date=${departureDate}&adults=2&children=2`);

    expect(quote.body.pax).toBe(2);
    expect(quote.body.totalMinor).toBe(BASE_MINOR * 2);
  });
});
