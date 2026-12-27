import { cairoDay } from '@tourpass/shared';
import { afterAll, afterEach, beforeAll, describe, expect, it } from 'vitest';

import { CreateBookingCommand } from '../../src/modules/booking/index.js';
import { ReleaseVoucherOnCancelJob } from '../../src/modules/promotions/jobs/release-voucher-on-cancel.job.js';
import { withQuote } from '../setup/quote.js';
import { startApi, type Browser, type TestApi } from '../setup/test-app.js';

/**
 * `TP-46` / `UC-B06`: applying a voucher code.
 *
 * It needs a database because all three acceptance criteria are claims about rows. That the quote
 * **shows** the discount is arithmetic over a `vouchers` row; that a refusal explains **why** is
 * the difference between six rows that are each wrong in their own way; and that a cancelled
 * booking **gives the use back** is a number in a column going down again, which nothing short of
 * a real transaction can show.
 *
 * It builds its own programme and its own vouchers. An integration test may not read a seeded row:
 * CI migrates an empty database and never seeds it, and the seeded codes are the prototype's demo
 * data, whose expiry dates are in 2026 and whose use counts are filler.
 */

const QUOTE = (slug: string, query: string): string => `/api/v1/website/programmes/${slug}/quote?${query}`;
const BOOKINGS = '/api/v1/website/bookings';

const run = Date.now().toString(36);
const slug = `tp46-trip-${run}`;
const otherSlug = `tp46-other-${run}`;
const code = (name: string): string => `TP46-${name}-${run}`.toUpperCase();
const email = (name: string): string => `tp46.${name}.${run}@example.invalid`;

const SEATS = 12;
const TRIP_DAYS = 3;
/** $100 a head, so two adults are $200 and a tenth of it is $20 — figures nobody has to divide. */
const BASE_MINOR = 10_000;
const DEPOSIT_PCT = 20;
const DAY_MS = 86_400_000;

let api: TestApi;
let programmeId: string;
let otherProgrammeId: string;
let departureDate: string;

const made: string[] = [];
const codes: string[] = [];

const key = (): string => `tp46-${run}-${Math.random().toString(36).slice(2)}-0000`;
const leadPhone = `011${String(Date.now()).slice(-8)}`;

interface QuotedVoucher {
  code: string;
  applied: boolean;
  refusal: string | null;
  discountMinor: number;
}

interface Quoted {
  tripMinor: number;
  addonsMinor: number;
  totalMinor: number;
  depositMinor: number;
  voucher: QuotedVoucher | null;
}

interface Created {
  ref: string;
  status: string;
  totalMinor: number;
}

interface Problem {
  code: string;
  status: number;
  title: string;
  details?: { fields?: { path: string; reason: string; message: string }[] };
}

/**
 * A voucher, built for one case and remembered so it can be cleared up.
 *
 * Every field is given by the caller rather than defaulted, because what each test is about is
 * one of them being wrong — a default `active: true` in here is a default the refusal cases would
 * have to override one at a time, and the one they forgot would pass for the wrong reason.
 */
async function voucher(input: {
  code: string;
  kind: 'percent' | 'fixed';
  value: number;
  scope?: 'all' | 'programme' | 'customer';
  programmeId?: string | null;
  expiresOn?: string | null;
  usageLimit?: number | null;
  usedCount?: number;
  active?: boolean;
}): Promise<string> {
  const created = await api.prisma.voucher.create({
    data: {
      code: input.code,
      kind: input.kind,
      value: input.value,
      scope: input.scope ?? 'all',
      programmeId: input.programmeId ?? null,
      expiresOn: input.expiresOn === undefined ? null : new Date(`${input.expiresOn}T00:00:00.000Z`),
      usageLimit: input.usageLimit === undefined ? null : input.usageLimit,
      usedCount: input.usedCount ?? 0,
      active: input.active ?? true,
    },
    select: { id: true },
  });

  codes.push(input.code);

  return created.id;
}

const askQuote = (browser: Browser, query: string, trip = slug): Promise<Quoted> =>
  browser.call<Quoted>(QUOTE(trip, query)).then((reply) => {
    if (reply.status !== 200) {
      throw new Error(`The quote failed: ${String(reply.status)} ${JSON.stringify(reply.body)}`);
    }

    return reply.body;
  });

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

const book = async (
  browser: Browser,
  payload: Record<string, unknown>,
): Promise<{ status: number; body: Created & Problem }> => {
  const reply = await browser.call<Created & Problem>(BOOKINGS, {
    method: 'POST',
    headers: { 'content-type': 'application/json', 'idempotency-key': key() },
    body: JSON.stringify(await withQuote(browser, payload)),
  });

  if (reply.status === 201) made.push(reply.body.ref);

  return { status: reply.status, body: reply.body };
};

const usedCountOf = (voucherCode: string): Promise<number> =>
  api.prisma.voucher
    .findUniqueOrThrow({ where: { code: voucherCode }, select: { usedCount: true } })
    .then((row) => row.usedCount);

beforeAll(async () => {
  api = await startApi();

  const type = await api.prisma.programmeType.upsert({
    where: { code: 'package' },
    update: {},
    create: { code: 'package', name: { en: 'Package', ar: 'باقة' } },
  });

  const day = new Date(Date.now() + 30 * DAY_MS);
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

  programmeId = (await api.prisma.programme.create({ data: trip(slug), select: { id: true } })).id;
  // A second trip, so a `programme`-scoped voucher can be refused on the **wrong** trip with a
  // real programme on the other end rather than an invented id.
  otherProgrammeId = (await api.prisma.programme.create({ data: trip(otherSlug), select: { id: true } })).id;
});

afterEach(async () => {
  if (made.length > 0) {
    await api.prisma.voucherRedemption.deleteMany({
      where: { booking: { ref: { in: made } } },
    });
    await api.prisma.booking.deleteMany({ where: { ref: { in: made } } });
    made.length = 0;
  }

  if (codes.length > 0) {
    await api.prisma.voucherRedemption.deleteMany({ where: { voucher: { code: { in: codes } } } });
    await api.prisma.voucher.deleteMany({ where: { code: { in: codes } } });
    codes.length = 0;
  }

  await api.prisma.customer.deleteMany({ where: { email: { endsWith: `${run}@example.invalid` } } });
  await api.prisma.customer.deleteMany({ where: { phone: { startsWith: `+20${leadPhone.slice(1, -1)}` } } });
  await api.prisma.departure.updateMany({ where: { programmeId }, data: { seatsSold: 0 } });
  await api.prisma.idempotencyKey.deleteMany({ where: { idemKey: { contains: run } } });
  await api.prisma.storedQuote.deleteMany({
    where: { programmeId: { in: [programmeId, otherProgrammeId] } },
  });
});

afterAll(async () => {
  const ids = [programmeId, otherProgrammeId].filter(Boolean);

  if (ids.length > 0) {
    // `bookings` and `departures` are `ON DELETE RESTRICT`, so they go first or the programme
    // refuses to — the third time this project has learnt which end cascades.
    await api.prisma.booking.deleteMany({ where: { programmeId: { in: ids } } });
    await api.prisma.departure.deleteMany({ where: { programmeId: { in: ids } } });
    await api.prisma.programme.deleteMany({ where: { id: { in: ids } } });
  }

  await api.prisma.customer.deleteMany({ where: { email: { endsWith: `${run}@example.invalid` } } });
  await api.close();
});

describe('TP-46 criterion 1: a valid code shows the discount and the new total', () => {
  it('TP-46 takes a percentage off the trip', async () => {
    const applied = code('pct');
    await voucher({ code: applied, kind: 'percent', value: 10 });

    const quoted = await askQuote(api.browser(), `date=${departureDate}&adults=2&voucher=${applied}`);

    expect(quoted.tripMinor).toBe(20_000);
    expect(quoted.voucher).toEqual({
      code: applied,
      applied: true,
      refusal: null,
      discountMinor: 2000,
    });
    expect(quoted.totalMinor).toBe(18_000);
    // The deposit is of what is actually charged, not of the price before the code.
    expect(quoted.depositMinor).toBe(3600);
  });

  it('TP-46 takes a fixed amount off the trip', async () => {
    const applied = code('flat');
    await voucher({ code: applied, kind: 'fixed', value: 2500 });

    const quoted = await askQuote(api.browser(), `date=${departureDate}&adults=2&voucher=${applied}`);

    expect(quoted.voucher?.discountMinor).toBe(2500);
    expect(quoted.totalMinor).toBe(17_500);
  });

  it('TP-46 matches a code however it was typed', async () => {
    const applied = code('case');
    await voucher({ code: applied, kind: 'percent', value: 10 });

    const quoted = await askQuote(
      api.browser(),
      `date=${departureDate}&adults=2&voucher=${encodeURIComponent(`  ${applied.toLowerCase()}  `)}`,
    );

    expect(quoted.voucher?.applied).toBe(true);
    // Answered as it is stored, so the page shows it the way it was issued.
    expect(quoted.voucher?.code).toBe(applied);
  });

  it('TP-46 never gives more off than the trip costs', async () => {
    const applied = code('huge');
    await voucher({ code: applied, kind: 'fixed', value: 1_000_000 });

    const quoted = await askQuote(api.browser(), `date=${departureDate}&adults=2&voucher=${applied}`);

    expect(quoted.voucher?.discountMinor).toBe(20_000);
    expect(quoted.totalMinor).toBe(0);
  });

  it('TP-46 books at the discounted price and records what came off', async () => {
    const applied = code('book');
    await voucher({ code: applied, kind: 'percent', value: 10 });

    const made = await book(api.browser(), bookingBody({ voucher: applied }));

    expect(made.status).toBe(201);
    expect(made.body.totalMinor).toBe(18_000);

    const redemption = await api.prisma.voucherRedemption.findFirstOrThrow({
      where: { booking: { ref: made.body.ref } },
      select: { discountMinor: true },
    });

    expect(redemption.discountMinor).toBe(2000);
    expect(await usedCountOf(applied)).toBe(1);
  });
});

describe('TP-46 criterion 2: a code that cannot be used says why', () => {
  /**
   * Six reasons, and the price still comes back.
   *
   * **A refusal is reported on the quote and never thrown.** A visitor who mistypes a code must
   * see the trip's real total as well as the reason: a 422 would leave the page with neither, and
   * the prototype's own single "That code is not valid." would leave them with no idea what to do.
   */
  const cases: [string, string, Parameters<typeof voucher>[0] | null][] = [
    ['an unknown code', 'not_found', null],
    ['a code that is switched off', 'inactive', { code: '', kind: 'percent', value: 10, active: false }],
    [
      'a code whose last day has gone',
      'expired',
      { code: '', kind: 'percent', value: 10, expiresOn: '2020-01-01' },
    ],
    [
      'a code that has been used up',
      'used_up',
      { code: '', kind: 'percent', value: 10, usageLimit: 3, usedCount: 3 },
    ],
    [
      'a code scoped to a customer, which nothing can evaluate',
      'scope_not_supported',
      { code: '', kind: 'percent', value: 10, scope: 'customer' },
    ],
  ];

  it.each(cases)('TP-46 reports %s as %s, with the price', async (_what, refusal, row) => {
    const asked = code(refusal);
    if (row) await voucher({ ...row, code: asked });

    const quoted = await askQuote(api.browser(), `date=${departureDate}&adults=2&voucher=${asked}`);

    expect(quoted.voucher).toEqual({ code: asked, applied: false, refusal, discountMinor: 0 });
    expect(quoted.totalMinor).toBe(20_000);
  });

  it('TP-46 reports a code issued for another trip as wrong_programme', async () => {
    const asked = code('otherTrip');
    await voucher({
      code: asked,
      kind: 'percent',
      value: 10,
      scope: 'programme',
      programmeId: otherProgrammeId,
    });

    const here = await askQuote(api.browser(), `date=${departureDate}&adults=2&voucher=${asked}`);
    expect(here.voucher?.refusal).toBe('wrong_programme');

    // And it works on the trip it was issued for, which is what makes the refusal above a scope
    // check rather than a code that never worked anywhere.
    const there = await askQuote(api.browser(), `date=${departureDate}&adults=2&voucher=${asked}`, otherSlug);
    expect(there.voucher?.applied).toBe(true);
  });

  it('TP-46 says a code is dead before it says it is for another trip', async () => {
    // Both are true of this one. Telling the holder of an expired code "this is for the Nile
    // cruise" sends them to book the cruise and be refused a second time.
    const asked = code('deadAndWrong');
    await voucher({
      code: asked,
      kind: 'percent',
      value: 10,
      scope: 'programme',
      programmeId: otherProgrammeId,
      expiresOn: '2020-01-01',
    });

    const quoted = await askQuote(api.browser(), `date=${departureDate}&adults=2&voucher=${asked}`);

    expect(quoted.voucher?.refusal).toBe('expired');
  });

  it('TP-46 still works all through the day printed on it', async () => {
    // `cairoDay()`, not `toISOString()`. The rule compares against today **in Cairo** (`D12`),
    // and `toISOString()` gives the UTC day — so between 22:00 and midnight UTC, which is the
    // first two hours of a Cairo day, this created a voucher that expired *yesterday* and
    // asserted it still worked. Red for two hours out of every twenty-four and green for the
    // other twenty-two; found by running the suite at 00:29 Cairo. Exactly the fault `TP-36`
    // recorded for `balanceDueOn`, in a test rather than in the code.
    const asked = code('today');
    await voucher({ code: asked, kind: 'percent', value: 10, expiresOn: cairoDay() });

    const quoted = await askQuote(api.browser(), `date=${departureDate}&adults=2&voucher=${asked}`);

    expect(quoted.voucher?.applied).toBe(true);
  });

  it('TP-46 refuses the booking when the code died between the quote and it', async () => {
    // The quote is agreed while the code is alive, then the last use goes. The booking must not be
    // charged the undiscounted price in silence — the visitor agreed to a total (`D7`).
    const asked = code('raced');
    await voucher({ code: asked, kind: 'percent', value: 10, usageLimit: 1, usedCount: 0 });

    const browser = api.browser();
    const body = await withQuote(browser, bookingBody({ voucher: asked }));

    await api.prisma.voucher.update({ where: { code: asked }, data: { usedCount: 1 } });

    const refused = await book(browser, body);

    expect(refused.status).toBe(422);
    expect(refused.body.code).toBe('VALIDATION_FAILED');
    expect(refused.body.details?.fields?.[0]?.path).toBe('voucher');
    expect(refused.body.details?.fields?.[0]?.reason).toBe('used_up');
    // And a fresh quote to accept the new price with, the same as `QUOTE_EXPIRED` carries. A dead
    // end here is a lost booking: the code is gone, the trip is not.
    expect(refused.body.details).toMatchObject({ totalMinor: 20_000 });
    expect(typeof (refused.body.details as { quoteId?: unknown }).quoteId).toBe('string');
  });

  it('TP-46 refuses a booking that drops the code its quote was priced with', async () => {
    const asked = code('dropped');
    await voucher({ code: asked, kind: 'percent', value: 10 });

    const browser = api.browser();
    const agreed = await withQuote(browser, bookingBody({ voucher: asked }));
    const without = await book(browser, { ...agreed, voucher: null });

    expect(without.status).toBe(422);
    expect(without.body.details?.fields?.[0]?.path).toBe('voucher');
  });
});

describe('TP-46 the last use of a limited code', () => {
  /**
   * Six bookings at once for a code that allows one.
   *
   * **This is what `FOR UPDATE` on the voucher row is for**, and it is the same argument
   * `TP-99` makes about seats: "the first 100 bookings" is a promise with money behind it, and
   * without the lock two transactions both read `usedCount: 0`, both decide the code is live and
   * both take the discount — the count ends at 2 and TourPass has given away a discount it did not
   * offer.
   *
   * `CreateBookingCommand` is called directly, not over HTTP, for the reason `TP-101` recorded:
   * **HTTP requests to one Node process do not overlap** the way a test intends — each transaction
   * commits before the next one looks, so the window never opens and a broken version passes.
   * Everything else is real: real transactions, a real lock, a real PostgreSQL.
   *
   * **They book with no date, and that is what makes the test mean anything.** The first version
   * raced six bookings onto one departure and passed with `FOR UPDATE` deleted — because
   * `TakeSeatsCommand` locks the departure row first, so all six transactions were already
   * serialised by the seat lock and the voucher was never read concurrently at all. Two bookings
   * on **different** departures share no such lock, and an `all`-scoped code is exactly the thing
   * two unrelated bookings reach for at once. A date of null is the cheapest way to have no
   * departure in the way, and it is a path the API supports in its own right.
   */
  it('TP-46 is taken once however many bookings race for it', async () => {
    const asked = code('race');
    await voucher({ code: asked, kind: 'percent', value: 10, usageLimit: 1, usedCount: 0 });

    const createBooking = api.get(CreateBookingCommand);
    const racers = 6;

    // Each racer agrees its own quote and brings its own lead, because a customer row is found or
    // created **outside** the transaction and two racers sharing an email would collide there
    // instead — on the unique index, which is not the thing under test.
    const quotes = await Promise.all(
      [...Array(racers).keys()].map(async (n) => {
        const browser = api.browser();
        const body = await withQuote(
          browser,
          bookingBody({
            date: null,
            voucher: asked,
            lead: {
              fullName: `Racer ${String(n)}`,
              email: email(`racer${String(n)}`),
              phone: `015${String(n)}${String(Date.now()).slice(-7)}`,
            },
          }),
        );

        return body;
      }),
    );

    const results = await Promise.allSettled(
      quotes.map((body) =>
        createBooking.run({
          programmeSlug: slug,
          quoteId: body['quoteId'] as string,
          date: null,
          adults: 2,
          children: 0,
          infants: 0,
          singleRooms: 0,
          addons: [],
          voucher: asked,
          offerToken: null,
          lead: body['lead'] as never,
          travellers: body['travellers'] as never,
        }),
      ),
    );

    for (const result of results) {
      if (result.status === 'fulfilled') made.push(result.value.ref);
    }

    const discounted = await api.prisma.voucherRedemption.count({
      where: { voucher: { code: asked } },
    });

    expect(discounted).toBe(1);
    expect(await usedCountOf(asked)).toBe(1);
  });
});

describe('TP-46 criterion 3: a cancelled booking gives the use back', () => {
  it('TP-46 releases the use when BookingCancelled arrives', async () => {
    const asked = code('cancel');
    await voucher({ code: asked, kind: 'percent', value: 10, usageLimit: 1, usedCount: 0 });

    const browser = api.browser();
    const created = await book(browser, bookingBody({ voucher: asked }));
    expect(created.status).toBe(201);
    expect(await usedCountOf(asked)).toBe(1);

    /**
     * A second booking does not get it, which is what makes the release below worth anything.
     *
     * It is **not refused**, and the first version of this test expected it to be: the quote is
     * taken after the code has run out, so this visitor is shown the full price and agrees to it.
     * They book at $200 with a code that did nothing, which is the right answer — being told
     * "refused" after being quoted the full price would be a refusal of something they never
     * asked for. What must not happen is a second discount, and that is what is asserted.
     */
    const second = await book(
      api.browser(),
      bookingBody({
        voucher: asked,
        lead: { fullName: 'Ann Reed', email: email('ann'), phone: `012${String(Date.now()).slice(-8)}` },
      }),
    );
    expect(second.status).toBe(201);
    expect(second.body.totalMinor).toBe(20_000);
    expect(await usedCountOf(asked)).toBe(1);
    expect(await api.prisma.voucherRedemption.count({ where: { booking: { ref: second.body.ref } } })).toBe(
      0,
    );

    const booking = await api.prisma.booking.findUniqueOrThrow({
      where: { ref: created.body.ref },
      select: { id: true },
    });

    // The handler, called the way the worker calls it: `JobRunner` hands a job's `data` to this
    // method, so invoking it directly is the same call with the queue left out.
    await api.get(ReleaseVoucherOnCancelJob).run({
      bookingId: booking.id,
      reference: created.body.ref,
      departureId: null,
      seats: 2,
      reason: 'hold_expired',
    });

    expect(await usedCountOf(asked)).toBe(0);
    expect(await api.prisma.voucherRedemption.count({ where: { bookingId: booking.id } })).toBe(0);
  });

  it('TP-46 changes nothing the second time the same event arrives', async () => {
    // pg-boss delivers at least once, so this is not a hypothetical: a handler that decremented
    // on every delivery would make a limited voucher usable for ever.
    //
    // **It starts at two uses, and the number matters.** From zero the count cannot go below zero
    // anyway — `Math.max` clamps it — so a handler that decremented twice would still read 0 and
    // this test would pass a broken release. Watched failing from two, which is where a real
    // voucher is: other people have used it.
    const asked = code('twice');
    await voucher({ code: asked, kind: 'percent', value: 10, usageLimit: 5, usedCount: 2 });

    const created = await book(api.browser(), bookingBody({ voucher: asked }));
    const booking = await api.prisma.booking.findUniqueOrThrow({
      where: { ref: created.body.ref },
      select: { id: true },
    });

    const cancelled = {
      bookingId: booking.id,
      reference: created.body.ref,
      departureId: null,
      seats: 2,
      reason: 'hold_expired' as const,
    };

    expect(await usedCountOf(asked)).toBe(3);

    const job = api.get(ReleaseVoucherOnCancelJob);
    await job.run(cancelled);
    await job.run(cancelled);

    expect(await usedCountOf(asked)).toBe(2);
  });

  it('TP-46 does nothing for a cancelled booking that carried no code', async () => {
    const created = await book(api.browser(), bookingBody());
    const booking = await api.prisma.booking.findUniqueOrThrow({
      where: { ref: created.body.ref },
      select: { id: true },
    });

    await expect(
      api.get(ReleaseVoucherOnCancelJob).run({
        bookingId: booking.id,
        reference: created.body.ref,
        departureId: null,
        seats: 2,
        reason: 'traveller',
      }),
    ).resolves.toBeUndefined();
  });
});
