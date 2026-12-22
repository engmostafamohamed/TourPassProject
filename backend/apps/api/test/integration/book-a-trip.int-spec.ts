import { afterAll, afterEach, beforeAll, describe, expect, it } from 'vitest';

import { withQuote } from '../setup/quote.js';
import { startApi, type Browser, type TestApi } from '../setup/test-app.js';

/**
 * `UC-B01` — book a trip (`TP-41`, test `TP-312`).
 *
 * The write. Everything before it was reading: this is where a visitor's choices become rows, a
 * seat stops being available to anybody else, and money starts being owed.
 *
 * Three of the four acceptance criteria are claims that only a database can answer — a reference
 * exists and is unique, pressing twice makes one booking, the price is *saved with* the booking
 * and survives a change to the programme. The fourth, "confirmed after the payment webhook", is
 * `TP-45` and `TP-101`; what is checked here is that a booking is **never** created confirmed.
 */

const BOOKINGS = '/api/v1/website/bookings';

const run = Date.now().toString(36);
const slug = `tp41-trip-${run}`;
const email = (name: string): string => `tp41.${name}.${run}@example.invalid`;

const SEATS = 4;
const TRIP_DAYS = 3;
const BASE_MINOR = 10_000;
const DEPOSIT_PCT = 20;
const HOLD_HOURS = 24;
const DAY_MS = 86_400_000;

let api: TestApi;
let programmeId: string;
let departureDate: string;

/** Everything this test made, cleared between cases so each starts from an empty coach. */
const made: string[] = [];

const key = (): string => `tp41-${run}-${Math.random().toString(36).slice(2)}-0000`;

const addonCode = `tp41-fasttrack-${run}`;
const ADDON_MINOR = 3_000;

/**
 * A number nothing else in the database has.
 *
 * `Customer.phone` is unique and `afterEach` clears customers by **email**, so a fixed number
 * survives anything created outside this file — which is what happened: a booking made by hand
 * against the running API left `+201001234567` behind, and the "creates a customer" test then
 * attached to that row instead of making one. Eight digits after `10`, from the clock.
 */
const leadPhone = `010${String(Date.now()).slice(-8)}`;

interface Created {
  ref: string;
  status: string;
  totalMinor: number;
  depositMinor: number;
  currency: string;
  heldUntil: string | null;
}

interface Problem {
  code: string;
  status: number;
  details?: Record<string, unknown>;
}

const body = (over: Record<string, unknown> = {}): Record<string, unknown> => ({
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

const post = async (
  browser: Browser,
  payload: Record<string, unknown>,
  idempotencyKey = key(),
): Promise<{ status: number; body: Created & Problem }> => {
  const reply = await browser.call<Created & Problem>(BOOKINGS, {
    method: 'POST',
    headers: { 'content-type': 'application/json', 'idempotency-key': idempotencyKey },
    // Every booking agrees a price first, the way a visitor's browser does (`TP-369`). A payload
    // that already carries a `quoteId` is left alone, so a case can hand over a stale one.
    body: JSON.stringify(await withQuote(browser, payload)),
  });

  if (reply.status === 201) made.push(reply.body.ref);

  return { status: reply.status, body: reply.body };
};

beforeAll(async () => {
  api = await startApi();

  const type = await api.prisma.programmeType.upsert({
    where: { code: 'package' },
    update: {},
    create: { code: 'package', name: { en: 'Package', ar: 'باقة' } },
  });

  const day = new Date(Date.now() + 20 * DAY_MS);
  const startDate = new Date(Date.UTC(day.getUTCFullYear(), day.getUTCMonth(), day.getUTCDate()));
  departureDate = startDate.toISOString().slice(0, 10);

  const programme = await api.prisma.programme.create({
    data: {
      slug,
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
          holdHours: HOLD_HOURS,
        },
      },
      departures: { create: { startDate, seats: SEATS, seatsSold: 0 } },
    },
    select: { id: true },
  });

  programmeId = programme.id;

  // One extra, so a booking that picks it can be checked to have written a `BookingAddon` row.
  // Nothing covered that until running it by hand against `abusimbel` — which sells no add-ons
  // at all, so the pick was correctly ignored and proved nothing.
  await api.prisma.addon.create({
    data: {
      code: addonCode,
      kind: 'activity',
      unit: 'per_person',
      priceMinor: 3_000,
      costMinor: 0,
      name: { en: 'Fast-track', ar: 'مسار سريع' },
      groupName: '',
      programmes: { create: { programmeId } },
    },
  });
});

afterEach(async () => {
  // Bookings cascade their travellers and add-ons; the customers they created go too, so the
  // next case starts as a stranger again.
  if (made.length > 0) {
    await api.prisma.booking.deleteMany({ where: { ref: { in: made } } });
    made.length = 0;
  }

  await api.prisma.customer.deleteMany({ where: { email: { endsWith: `${run}@example.invalid` } } });
  // By number too: the race test books as two other people, and a leftover row with one of
  // their numbers would make the next case attach to it instead of creating a customer.
  await api.prisma.customer.deleteMany({ where: { phone: { startsWith: `+20${leadPhone.slice(1, -1)}` } } });
  await api.prisma.departure.updateMany({ where: { programmeId }, data: { seatsSold: 0 } });
  await api.prisma.idempotencyKey.deleteMany({ where: { idemKey: { contains: run } } });
});

afterAll(async () => {
  if (programmeId) {
    await api.prisma.booking.deleteMany({ where: { programmeId } });
    await api.prisma.departure.deleteMany({ where: { programmeId } });
    // The programme first: `ProgrammeAddon` cascades from it, not from the add-on.
    await api.prisma.programme.delete({ where: { id: programmeId } });
    await api.prisma.addon.deleteMany({ where: { code: addonCode } });
  }

  await api.prisma.customer.deleteMany({ where: { email: { endsWith: `${run}@example.invalid` } } });
  await api.close();
});

describe('TP-41 creating the booking', () => {
  it('TP-41 creates it with a reference of the shape the issue names', async () => {
    const reply = await post(api.browser(), body());

    expect(reply.status).toBe(201);
    expect(reply.body.ref).toMatch(/^TP-TP41-\d{4}$/);
    expect(reply.body.currency).toBe('USD');
  });

  it('TP-41 never creates one confirmed', async () => {
    const reply = await post(api.browser(), body());

    // `D31 §2`: a held booking becomes confirmed **only** through a payment event. `TP-45` and
    // `TP-101` are what move it; nothing here may shortcut that.
    expect(reply.body.status).toBe('held');

    const row = await api.prisma.booking.findUniqueOrThrow({
      where: { ref: reply.body.ref },
      select: { status: true, paymentStatus: true, paidMinor: true, heldUntil: true },
    });

    expect(row).toMatchObject({ status: 'held', paymentStatus: 'awaiting', paidMinor: 0 });
    expect(row.heldUntil).not.toBeNull();
  });

  it('TP-41 holds the seats until heldUntil, from the schedule', async () => {
    // Criterion 4's first half. Releasing them is `UC-J01`, which is a job and not this story.
    const reply = await post(api.browser(), body());
    const held = new Date(reply.body.heldUntil ?? '').getTime();

    expect(held - Date.now()).toBeGreaterThan((HOLD_HOURS - 1) * 3_600_000);
    expect(held - Date.now()).toBeLessThan((HOLD_HOURS + 1) * 3_600_000);
  });

  it('TP-41 takes the seats, so the next visitor sees fewer', async () => {
    await post(api.browser(), body());

    const departure = await api.prisma.departure.findFirstOrThrow({
      where: { programmeId },
      select: { seatsSold: true },
    });

    expect(departure.seatsSold).toBe(2);
  });

  it('TP-41 writes one traveller row per person, with the names that were sent', async () => {
    const reply = await post(api.browser(), body());
    const travellers = await api.prisma.bookingTraveller.findMany({
      where: { booking: { ref: reply.body.ref } },
      select: { fullName: true, ageGroup: true },
      orderBy: { fullName: 'asc' },
    });

    expect(travellers).toEqual([
      { fullName: 'Mark Whitfield', ageGroup: 'adult' },
      { fullName: 'Sarah Whitfield', ageGroup: 'adult' },
    ]);
  });

  it('TP-41 writes a row for every extra, at the price it was sold at', async () => {
    const reply = await post(api.browser(), body({ addons: [{ code: addonCode }] }));

    const rows = await api.prisma.bookingAddon.findMany({
      where: { booking: { ref: reply.body.ref } },
      select: { qty: true, unitPriceMinor: true, totalMinor: true, addon: { select: { code: true } } },
    });

    // Two travellers at $30 each. `unitPriceMinor` is the catalogue's own figure, not the total
    // divided back out — dividing would turn a per-group price into a fraction of itself.
    expect(rows).toEqual([
      {
        qty: 2,
        unitPriceMinor: ADDON_MINOR,
        totalMinor: ADDON_MINOR * 2,
        addon: { code: addonCode },
      },
    ]);
    expect(reply.body.totalMinor).toBe(BASE_MINOR * 2 + ADDON_MINOR * 2);
  });

  it('TP-41 books cleanly when a code the programme does not sell is sent', async () => {
    // The quote ignores it, so no line is priced and no row is written. The first draft wrote
    // `addonId: ''` for a line with no catalogue entry, which is not a UUID — PostgreSQL would
    // have refused the insert and taken the whole booking down, after the seats were locked.
    const reply = await post(api.browser(), body({ addons: [{ code: 'not-a-real-addon' }] }));

    expect(reply.status).toBe(201);
    expect(reply.body.totalMinor).toBe(BASE_MINOR * 2);
    expect(await api.prisma.bookingAddon.count({ where: { booking: { ref: reply.body.ref } } })).toBe(0);
  });

  it('TP-41 works out the price itself and takes none from the body', async () => {
    // `D7`. The body carries no total, and sending one changes nothing: 2 adults at $100 is $200,
    // whatever anybody claims.
    const reply = await post(api.browser(), body({ totalMinor: 1, depositMinor: 1 }));

    expect(reply.body.totalMinor).toBe(BASE_MINOR * 2);
    expect(reply.body.depositMinor).toBe((BASE_MINOR * 2 * DEPOSIT_PCT) / 100);
  });
});

describe('TP-41 pressing Pay twice', () => {
  it('TP-41 creates one booking and answers with the same one', async () => {
    const browser = api.browser();
    const idem = key();

    // The **same** body twice, quote id included, which is what a browser sends when somebody
    // presses the button again. Agreeing a fresh quote on the retry would make it a different
    // request, and the endpoint is right to say so — see the case below (`TP-369`).
    const payload = await withQuote(browser, body());

    const first = await post(browser, payload, idem);
    const second = await post(browser, payload, idem);

    expect(first.status).toBe(201);
    expect(second.body.ref).toBe(first.body.ref);
    expect(await api.prisma.booking.count({ where: { programmeId } })).toBe(1);
  });

  // Found by making the quote id required: the idempotency check compares the whole body, so a
  // retry that agrees a new price is a retry of something else. That is the honest answer — the
  // caller is asking to be charged a figure the first request never carried — and it is asserted
  // rather than worked around, because the alternative is an endpoint that silently honours the
  // first price for a request that asked for the second.
  it('TP-369 refuses a retry that carries a different quote', async () => {
    const browser = api.browser();
    const idem = key();

    const first = await post(browser, body(), idem);
    const second = await post(browser, body(), idem);

    expect(first.status).toBe(201);
    expect(second.status).toBe(422);
    expect(second.body.code).toBe('VALIDATION_FAILED');
    expect(await api.prisma.booking.count({ where: { programmeId } })).toBe(1);
  });

  it('TP-41 takes the seats once, not twice', async () => {
    const browser = api.browser();
    const idem = key();
    const payload = await withQuote(browser, body());

    await post(browser, payload, idem);
    await post(browser, payload, idem);

    const departure = await api.prisma.departure.findFirstOrThrow({
      where: { programmeId },
      select: { seatsSold: true },
    });

    // Two seats, not four. Without the key the second press would take the rest of the coach.
    expect(departure.seatsSold).toBe(2);
  });

  it('TP-41 refuses the same key used for a different booking', async () => {
    const idem = key();
    await post(api.browser(), body(), idem);

    // Returning the first answer would be answering a question nobody asked; running the second
    // would make the key meaningless.
    const other = await post(
      api.browser(),
      body({ adults: 1, travellers: [{ fullName: 'Sarah Whitfield', ageGroup: 'adult' }] }),
      idem,
    );

    expect(other.status).toBe(422);
    expect(other.body.code).toBe('VALIDATION_FAILED');
  });

  it('TP-41 refuses a request with no key at all', async () => {
    const reply = await api.browser().call<Problem>(BOOKINGS, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(body()),
    });

    expect(reply.status).toBe(422);
    expect(reply.body.details).toMatchObject({ header: 'Idempotency-Key' });
  });
});

describe('TP-41 the price it was agreed at', () => {
  it('TP-41 saves the quote and the cancellation terms with the booking', async () => {
    const reply = await post(api.browser(), body());
    const row = await api.prisma.booking.findUniqueOrThrow({
      where: { ref: reply.body.ref },
      select: { priceSnapshot: true, policySnapshot: true, totalMinor: true },
    });

    expect(row.policySnapshot).toMatchObject({ depositPct: DEPOSIT_PCT, freeCancellationHours: 48 });
    expect(row.priceSnapshot).toMatchObject({ totalMinor: BASE_MINOR * 2, currency: 'USD' });
  });

  it('TP-41 does not change when the programme changes', async () => {
    const reply = await post(api.browser(), body());

    // The criterion, made executable: double the price and change the terms afterwards.
    await api.prisma.programme.update({
      where: { id: programmeId },
      data: { basePriceMinor: BASE_MINOR * 2, depositPct: 50, policy: { freeH: 0 } },
    });

    const row = await api.prisma.booking.findUniqueOrThrow({
      where: { ref: reply.body.ref },
      select: { totalMinor: true, priceSnapshot: true, policySnapshot: true },
    });

    expect(row.totalMinor).toBe(BASE_MINOR * 2);
    expect(row.policySnapshot).toMatchObject({ depositPct: DEPOSIT_PCT, freeCancellationHours: 48 });

    await api.prisma.programme.update({
      where: { id: programmeId },
      data: { basePriceMinor: BASE_MINOR, depositPct: DEPOSIT_PCT, policy: { freeH: 48 } },
    });
  });
});

describe('TP-41 the customer behind it', () => {
  it('TP-41 attaches the booking to an account whose email matches, and creates no duplicate', async () => {
    const existing = await api.prisma.customer.create({
      data: { email: email('sarah'), firstName: 'Nour', lastName: 'Hassan', passwordHash: '!' },
      select: { id: true },
    });

    const reply = await post(api.browser(), body());
    const row = await api.prisma.booking.findUniqueOrThrow({
      where: { ref: reply.body.ref },
      select: { customerId: true },
    });

    expect(row.customerId).toBe(existing.id);
    expect(await api.prisma.customer.count({ where: { email: email('sarah') } })).toBe(1);
  });

  it('TP-41 creates a customer for a visitor who has never booked, with no usable password', async () => {
    await post(api.browser(), body());
    const customer = await api.prisma.customer.findUniqueOrThrow({
      where: { email: email('sarah') },
      select: { firstName: true, lastName: true, phone: true, passwordHash: true },
    });

    // `D38` gives a password at the *end* of booking, and `TP-424` is what sets one. Until then
    // nothing can match this, because argon2 output never looks like it.
    expect(customer).toMatchObject({ firstName: 'Sarah', lastName: 'Whitfield', passwordHash: '!' });
    // E.164, so the next booking by the same person finds this row (`UC-B04`).
    // `010…` becomes `+2010…`: Egypt's country code is 20, and the leading zero goes.
    expect(customer.phone).toBe(`+20${leadPhone.slice(1)}`);
  });
});

describe('TP-41 what it refuses', () => {
  it('TP-41 refuses a party whose ages do not match what was priced', async () => {
    const reply = await post(
      api.browser(),
      body({
        children: 1,
        travellers: [
          { fullName: 'Sarah Whitfield', ageGroup: 'adult' },
          { fullName: 'Mark Whitfield', ageGroup: 'adult' },
        ],
      }),
    );

    expect(reply.status).toBe(422);
    expect(await api.prisma.booking.count({ where: { programmeId } })).toBe(0);
  });

  it('TP-41 refuses a traveller with no name, before anything is saved', async () => {
    const reply = await post(
      api.browser(),
      body({
        travellers: [
          { fullName: 'Sarah Whitfield', ageGroup: 'adult' },
          { fullName: '  ', ageGroup: 'adult' },
        ],
      }),
    );

    expect(reply.status).toBe(422);
    expect(await api.prisma.booking.count({ where: { programmeId } })).toBe(0);
  });

  // Since `TP-369` a date with no departure cannot be *quoted*, so the ordinary path never
  // reaches the booking at all — which is a better refusal, one step earlier, and is asserted
  // where it now happens.
  it('TP-369 refuses to quote a date with no departure', async () => {
    const reply = await api.browser().call<Problem>('/api/v1/website/quotes', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ programme: slug, date: '2099-01-01', adults: 2, addons: [] }),
    });

    expect(reply.status).toBe(404);
    expect(reply.body.code).toBe('NOT_FOUND');
  });

  // The booking's own check is still there and still worth having: a departure can be withdrawn
  // between the quote and the booking, which is exactly the window the stored quote exists for.
  // Reaching it needs a real quote and then no departure, which is what this arranges.
  it('TP-41 refuses a booking whose departure went after it was quoted', async () => {
    const browser = api.browser();
    const payload = await withQuote(browser, body());

    const departure = await api.prisma.departure.findFirstOrThrow({
      where: { programmeId },
      select: { id: true, startDate: true, seats: true },
    });
    await api.prisma.departure.delete({ where: { id: departure.id } });

    try {
      const reply = await post(browser, payload);

      expect(reply.status).toBe(404);
      expect(reply.body.code).toBe('NOT_FOUND');
      expect(reply.body.details?.date).toBe(departureDate);
    } finally {
      // `afterEach` resets `seatsSold` and does not put a departure back, so the next case would
      // have nothing to book.
      await api.prisma.departure.create({
        data: { programmeId, startDate: departure.startDate, seats: departure.seats, seatsSold: 0 },
      });
    }
  });

  it('TP-41 refuses an unpublished programme', async () => {
    // An explicit id, so the test helper does not try to quote a programme that is not there and
    // fail one step too early. The programme is looked up before the quote is honoured, so this
    // is the programme's refusal and `details.slug` is what says so.
    const reply = await post(
      api.browser(),
      body({ programme: 'no-such-programme', quoteId: '00000000-0000-7000-8000-000000000000' }),
    );

    expect(reply.status).toBe(404);
    expect(reply.body.details?.slug).toBe('no-such-programme');
  });

  it('TP-41 refuses a group over the booking maximum, and holds no seats for it', async () => {
    // **This used to expect 409 `DEPARTURE_FULL`,** because nothing checked the group limits and
    // the party reached `takeSeats` instead. `TP-453` enforces them, and 422 is the better
    // answer: five travellers exceed this programme's `maxPax` on *every* date, and telling
    // somebody "that date is full" sends them to try all the others for nothing — which is the
    // reason `group-size.ts` keeps the two ceilings apart in the first place.
    const reply = await post(
      api.browser(),
      body({
        adults: SEATS + 1,
        travellers: Array.from({ length: SEATS + 1 }, (_, index) => ({
          fullName: `Traveller ${String(index + 1)}`,
          ageGroup: 'adult',
        })),
      }),
    );

    expect(reply.status).toBe(422);
    expect(reply.body.code).toBe('VALIDATION_FAILED');
    expect(reply.body.details?.['fields']).toMatchObject([{ path: 'travellers', reason: 'above_maximum' }]);
    const departure = await api.prisma.departure.findFirstOrThrow({
      where: { programmeId },
      select: { seatsSold: true },
    });
    expect(departure.seatsSold).toBe(0);
  });

  it('TP-41 refuses a group the coach has no room for, which is a different refusal', async () => {
    // Within `maxPax`, so the limits allow it; the seats do not, because two are already sold.
    // Kept because the case above no longer reaches `takeSeats`, and `DEPARTURE_FULL` is the
    // answer a visitor should get when another date would still work.
    const first = await post(api.browser(), body({ adults: 2 }));
    expect(first.status).toBe(201);

    const second = await post(
      api.browser(),
      body({
        adults: SEATS,
        lead: { fullName: 'Omar Said', email: email('omar'), phone: `011${String(Date.now()).slice(-8)}` },
        travellers: Array.from({ length: SEATS }, (_, index) => ({
          fullName: `Traveller ${String(index + 1)}`,
          ageGroup: 'adult',
        })),
      }),
    );

    expect(second.status).toBe(409);
    expect(second.body.code).toBe('DEPARTURE_FULL');
    const departure = await api.prisma.departure.findFirstOrThrow({
      where: { programmeId },
      select: { seatsSold: true },
    });
    expect(departure.seatsSold).toBe(2);
  });
});

describe('TP-41 two people booking the last seats at once', () => {
  it('TP-41 creates one booking and leaves the coach full, not oversold', async () => {
    // Three seats left of four, two bookings of three. `TP-99`'s lock is what decides this, and
    // this is the first time anything calls it.
    await api.prisma.departure.updateMany({ where: { programmeId }, data: { seatsSold: 1 } });

    const three = {
      adults: 3,
      travellers: Array.from({ length: 3 }, (_, index) => ({
        fullName: `Traveller ${String(index + 1)}`,
        ageGroup: 'adult',
      })),
    };

    const [first, second] = await Promise.all([
      post(
        api.browser(),
        body({ ...three, lead: { fullName: 'A One', email: email('a'), phone: '01001234501' } }),
      ),
      post(
        api.browser(),
        body({ ...three, lead: { fullName: 'B Two', email: email('b'), phone: '01001234502' } }),
      ),
    ]);

    const created = [first, second].filter((reply) => reply.status === 201);
    const refused = [first, second].filter((reply) => reply.status === 409);

    expect(created).toHaveLength(1);
    expect(refused).toHaveLength(1);
    expect(refused[0]?.body.code).toBe('DEPARTURE_FULL');

    const departure = await api.prisma.departure.findFirstOrThrow({
      where: { programmeId },
      select: { seatsSold: true },
    });
    expect(departure.seatsSold).toBe(SEATS);
    expect(await api.prisma.booking.count({ where: { programmeId } })).toBe(1);
  });
});
