import { afterAll, afterEach, beforeAll, describe, expect, it } from 'vitest';

import { FakeGateway } from '../../src/modules/payments/index.js';
import { withQuote } from '../setup/quote.js';
import { startApi, type Browser, type TestApi } from '../setup/test-app.js';

/**
 * `UC-B11` — pay the balance (`TP-50`, test `TP-321`).
 *
 * The other end of `TP-45`. A booking confirmed by its deposit owes the rest, and until now
 * nothing could ask for it from the account that owes it: the only checkout was the website's
 * anonymous one. These are the three criteria against real rows — a real booking, a real deposit
 * confirmed by a signed callback, and then the balance — with only the provider faked (`D28`).
 *
 * It builds its own programme and departure. **An integration test may not read a seeded row**
 * (`TP-42` learned that in CI, where the database is migrated and never seeded).
 */

const run = Date.now().toString(36);
const slug = `tp50-balance-${run}`;
const DAY_MS = 86_400_000;
const BASE_MINOR = 30_000;
const DEPOSIT_PCT = 20;
const DEPOSIT_MINOR = 6_000;
const BALANCE_MINOR = 24_000;
const PASSWORD = 'a-long-enough-password';

let api: TestApi;
let gateway: FakeGateway;
let programmeId: string;
let departureDate: string;

const email = (who: string): string => `tp50.${who}.${run}@example.invalid`;
const phone = (digit: string): string => `010${String(Date.now()).slice(-7)}${digit}`;
const key = (): string => `tp50-${run}-${Math.random().toString(36).slice(2)}-0000`;

interface Problem {
  status: number;
  code: string;
  title: string;
  requestId: string;
  details?: Record<string, unknown>;
}

/** What a refusal actually tells the caller, once the per-request parts are set aside. */
const told = (problem: Problem) => ({ status: problem.status, code: problem.code, title: problem.title });

interface Trip {
  ref: string;
  status: string;
  paymentStatus: string;
  totalMinor: number;
  paidMinor: number;
  outstandingMinor: number;
}

interface Started {
  checkoutUrl: string;
  amountMinor: number;
  currency: string;
}

/** An account, signed in, in its own browser. */
async function accountOf(who: string, digit: string): Promise<{ browser: Browser; phone: string }> {
  const browser = api.browser(`vitest-${who}`);
  const mobile = phone(digit);
  const reply = await browser.call('/api/v1/client/auth/register', {
    method: 'POST',
    body: JSON.stringify({
      email: email(who),
      password: PASSWORD,
      phone: mobile,
      firstName: 'Hana',
      lastName: 'Zaki',
      whatsappConsent: false,
    }),
  });

  if (reply.status !== 201) throw new Error(`register failed: ${JSON.stringify(reply.body)}`);

  return { browser, phone: mobile };
}

/** Books a trip and confirms its deposit with a signed webhook — the state this story starts in. */
async function bookAndPayDeposit(browser: Browser, who: string, leadPhone: string): Promise<string> {
  const booking = await browser.call<{ ref: string }>('/api/v1/website/bookings', {
    method: 'POST',
    headers: { 'content-type': 'application/json', 'idempotency-key': key() },
    body: JSON.stringify(
      await withQuote(browser, {
        programme: slug,
        date: departureDate,
        adults: 1,
        children: 0,
        infants: 0,
        singleRooms: 0,
        addons: [],
        lead: { fullName: 'Hana Zaki', email: email(who), phone: leadPhone },
        travellers: [{ fullName: 'Hana Zaki', ageGroup: 'adult' }],
      }),
    ),
  });

  if (booking.status !== 201) throw new Error(`booking failed: ${JSON.stringify(booking.body)}`);

  const started = await browser.call<{ reference: string }>(
    `/api/v1/website/bookings/${booking.body.ref}/payments`,
    { method: 'POST', body: JSON.stringify({ choice: 'deposit' }) },
  );

  await settle(browser, started.body.reference);

  return booking.body.ref;
}

/** What the provider sends back when a payment goes through. */
const settle = (browser: Browser, reference: string, outcome: 'succeeded' | 'failed' = 'succeeded') =>
  browser.call('/api/v1/webhooks/paymob', {
    method: 'POST',
    body: gateway.callbackFor(reference, outcome).rawBody,
  });

/** The route this story is about. **No body at all** — there is nothing to choose. */
const payBalance = (browser: Browser, ref: string) =>
  browser.call<Started & Problem>(`/api/v1/client/trips/${ref}/payments`, { method: 'POST' });

const tripOf = (browser: Browser, ref: string) => browser.call<Trip>(`/api/v1/client/trips/${ref}`);

/** The newest payment attempt on a booking, so the callback can be aimed at it. */
async function latestReference(ref: string): Promise<string> {
  const payment = await api.prisma.payment.findFirstOrThrow({
    where: { booking: { ref } },
    orderBy: { createdAt: 'desc' },
    select: { idempotencyKey: true },
  });

  return payment.idempotencyKey ?? '';
}

let owner: { browser: Browser; phone: string };
let stranger: { browser: Browser; phone: string };

beforeAll(async () => {
  api = await startApi();
  gateway = api.get(FakeGateway);

  const type = await api.prisma.programmeType.upsert({
    where: { code: 'day' },
    update: {},
    create: { code: 'day', name: { en: 'Day trip', ar: 'رحلة يوم' } },
  });

  const day = new Date(Date.now() + 30 * DAY_MS);
  const startDate = new Date(Date.UTC(day.getUTCFullYear(), day.getUTCMonth(), day.getUTCDate()));
  departureDate = startDate.toISOString().slice(0, 10);

  const programme = await api.prisma.programme.create({
    data: {
      slug,
      typeId: type.id,
      status: 'published',
      title: { en: 'A trip that exists only for this test', ar: 'رحلة للاختبار' },
      days: 1,
      nights: 0,
      basePriceMinor: BASE_MINOR,
      currency: 'USD',
      depositPct: DEPOSIT_PCT,
      schedule: { create: { mode: 'dates', seatsPerDeparture: 40, cutoffHours: 12, minPax: 1, maxPax: 10 } },
      departures: { create: { startDate, seats: 40, seatsSold: 0 } },
    },
    select: { id: true },
  });

  programmeId = programme.id;
  owner = await accountOf('owner', '1');
  stranger = await accountOf('stranger', '2');
});

afterEach(async () => {
  // A suite cleans up what it creates. Confirming a payment writes an outbox row (`TP-53`) and
  // an invoice (`TP-371`), and `invoices` deliberately does **not** cascade from its booking — a
  // numbered document outlives what it was for (`D56`) — so it goes first or the booking delete
  // fails on `invoices_booking_id_fkey`.
  await api.prisma.outboxMessage.deleteMany({
    where: { toEmail: { endsWith: `${run}@example.invalid` } },
  });
  await api.prisma.invoiceLine.deleteMany({ where: { invoice: { booking: { programmeId } } } });
  await api.prisma.invoice.deleteMany({ where: { booking: { programmeId } } });
  await api.prisma.paymentEvent.deleteMany({ where: { payment: { booking: { programmeId } } } });
  await api.prisma.payment.deleteMany({ where: { booking: { programmeId } } });
  await api.prisma.bookingTraveller.deleteMany({ where: { booking: { programmeId } } });
  await api.prisma.booking.deleteMany({ where: { programmeId } });
  await api.prisma.departure.updateMany({ where: { programmeId }, data: { seatsSold: 0 } });
  await api.prisma.idempotencyKey.deleteMany({ where: { idemKey: { contains: run } } });
  await api.prisma.storedQuote.deleteMany({ where: { programmeId } });
});

afterAll(async () => {
  if (programmeId) {
    await api.prisma.departure.deleteMany({ where: { programmeId } });
    await api.prisma.programme.delete({ where: { id: programmeId } });
  }

  await api.prisma.customerSession.deleteMany({
    where: { customer: { email: { endsWith: `${run}@example.invalid` } } },
  });
  await api.prisma.customer.deleteMany({ where: { email: { endsWith: `${run}@example.invalid` } } });
  await api.close();
});

describe('TP-50 paying the balance', () => {
  it('TP-50 criterion 1: charges exactly what is owed, and the request names no amount', async () => {
    const ref = await bookAndPayDeposit(owner.browser, 'owner', owner.phone);

    const before = await tripOf(owner.browser, ref);
    expect(before.body).toMatchObject({
      paymentStatus: 'deposit_paid',
      paidMinor: DEPOSIT_MINOR,
      outstandingMinor: BALANCE_MINOR,
    });

    const started = await payBalance(owner.browser, ref);

    expect(started.status).toBe(201);
    // Exactly the balance — not the total, not the deposit again. The POST carried no body at
    // all, so this figure can only have come from the booking (`D7`).
    expect(started.body.amountMinor).toBe(BALANCE_MINOR);
    expect(started.body.currency).toBe('USD');
    expect(started.body.checkoutUrl).toContain('://');
  });

  it('TP-50 criterion 1: it is a `balance` payment, not a second `full` one', async () => {
    // The same money, a different line on an accountant's report. Nothing in the response says
    // so — the kind is not published here, because this route only ever makes one — so the row
    // is what is asserted.
    const ref = await bookAndPayDeposit(owner.browser, 'owner', owner.phone);
    await payBalance(owner.browser, ref);

    const payment = await api.prisma.payment.findFirstOrThrow({
      where: { booking: { ref } },
      orderBy: { createdAt: 'desc' },
      select: { kind: true, amountMinor: true, status: true },
    });

    expect(payment).toMatchObject({ kind: 'balance', amountMinor: BALANCE_MINOR, status: 'pending' });
  });

  it('TP-50 criterion 1: starting a payment confirms nothing on its own', async () => {
    // Only the signed webhook credits money (`TP-101`). Between the redirect and the callback
    // the trip still owes every piastre of its balance.
    const ref = await bookAndPayDeposit(owner.browser, 'owner', owner.phone);
    await payBalance(owner.browser, ref);

    expect((await tripOf(owner.browser, ref)).body).toMatchObject({
      paymentStatus: 'deposit_paid',
      paidMinor: DEPOSIT_MINOR,
      outstandingMinor: BALANCE_MINOR,
    });
  });

  it('TP-50 criterion 2: the webhook pays the trip in full and sends a receipt (TP-53)', async () => {
    // Carries `TP-53` as well, because this is where that defect's test lives now: a balance
    // callback used to answer **409** and credit nothing — `assertBookingMove` refusing
    // `confirmed → confirmed` — with the provider's money already taken. It was asserted
    // through the website's checkout until `D58` moved the balance here.
    const ref = await bookAndPayDeposit(owner.browser, 'owner', owner.phone);
    await payBalance(owner.browser, ref);

    const settled = await settle(owner.browser, await latestReference(ref));
    expect(settled.status).toBe(200);

    expect((await tripOf(owner.browser, ref)).body).toMatchObject({
      status: 'confirmed',
      paymentStatus: 'paid',
      paidMinor: BASE_MINOR,
      outstandingMinor: 0,
    });

    const messages = await api.prisma.outboxMessage.findMany({
      where: { toEmail: email('owner') },
      select: { template: true },
    });

    // A receipt for the balance, and **not** a second "booking confirmed": telling somebody
    // their trip is confirmed when they were told that a moment ago is the one email that makes
    // a product look broken.
    expect(messages.map((m) => m.template).sort()).toEqual(['booking_confirmed', 'payment_receipt']);
  });

  it('TP-50 criterion 2: the balance issues no second invoice', async () => {
    // `D56`/`D58`: a booking is invoiced once, for the whole trip, when it becomes a sale. The
    // invoice the deposit issued already carries the full price, so it **is** the final invoice;
    // a second document would put two numbers of the `TPI` series against one sale.
    const ref = await bookAndPayDeposit(owner.browser, 'owner', owner.phone);
    await payBalance(owner.browser, ref);
    await settle(owner.browser, await latestReference(ref));

    const invoices = await api.prisma.invoice.findMany({
      where: { booking: { ref } },
      select: { number: true, totalMinor: true },
    });

    expect(invoices).toHaveLength(1);
    expect(invoices[0]?.totalMinor).toBe(BASE_MINOR);
  });

  it('TP-50 criterion 3: a trip that owes nothing cannot be paid again', async () => {
    // What the hidden button is on this side. The page reads `outstandingMinor === 0` and draws
    // nothing, and the route refuses anyway — the frontend never decides what may be charged.
    const ref = await bookAndPayDeposit(owner.browser, 'owner', owner.phone);
    await payBalance(owner.browser, ref);
    await settle(owner.browser, await latestReference(ref));

    const again = await payBalance(owner.browser, ref);

    expect(again.status).toBe(409);
    expect(again.body.details).toMatchObject({ problem: 'nothing_left_to_pay' });
  });

  it('TP-50 criterion 3: a trip paid in full at booking owes nothing from the start', async () => {
    // Nobody has to have paid a *deposit* for the balance to be zero. `UC-B05` lets a visitor
    // pay everything at once, and such a booking must not then be offered a balance of nought.
    const browser = owner.browser;
    const booking = await browser.call<{ ref: string }>('/api/v1/website/bookings', {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'idempotency-key': key() },
      body: JSON.stringify(
        await withQuote(browser, {
          programme: slug,
          date: departureDate,
          adults: 1,
          children: 0,
          infants: 0,
          singleRooms: 0,
          addons: [],
          lead: { fullName: 'Hana Zaki', email: email('owner'), phone: owner.phone },
          travellers: [{ fullName: 'Hana Zaki', ageGroup: 'adult' }],
        }),
      ),
    });

    const started = await browser.call<{ reference: string }>(
      `/api/v1/website/bookings/${booking.body.ref}/payments`,
      { method: 'POST', body: JSON.stringify({ choice: 'full' }) },
    );
    await settle(browser, started.body.reference);

    expect((await tripOf(browser, booking.body.ref)).body.outstandingMinor).toBe(0);
    expect((await payBalance(browser, booking.body.ref)).status).toBe(409);
  });
});

describe('TP-50 what it refuses', () => {
  it('TP-50 refuses a cancelled booking, which nothing used to check', async () => {
    // Found while building this story: the status was read only to decide the
    // `held → pending_payment` move, so a booking `UC-J01` had already cancelled would have been
    // handed a working checkout page and charged for seats it no longer holds. Cancelled here by
    // hand rather than by waiting out a hold — the state is what is being tested, not the job.
    const ref = await bookAndPayDeposit(owner.browser, 'owner', owner.phone);
    await api.prisma.booking.update({ where: { ref }, data: { status: 'cancelled' } });

    const refused = await payBalance(owner.browser, ref);

    expect(refused.status).toBe(409);
    expect(refused.body.details).toMatchObject({ problem: 'booking_not_payable', status: 'cancelled' });
  });

  it('TP-50 refuses a trip that has already happened', async () => {
    const ref = await bookAndPayDeposit(owner.browser, 'owner', owner.phone);
    await api.prisma.booking.update({ where: { ref }, data: { status: 'completed' } });

    expect((await payBalance(owner.browser, ref)).status).toBe(409);
  });
});

describe('TP-50 whose balance it is', () => {
  it('TP-50 refuses somebody else the same way it refuses a reference nobody has', async () => {
    // `D55` ruling 2, inherited. The two refusals have to be **indistinguishable**, so they are
    // asserted against each other rather than each on its own: a 403 here would say *that
    // reference exists and is not yours*, which is a reference checker over a sequence of sales.
    const ref = await bookAndPayDeposit(owner.browser, 'owner', owner.phone);

    const theirs = await payBalance(stranger.browser, ref);
    const nobodys = await payBalance(stranger.browser, 'TP-ZZZZ-9999');

    expect(theirs.status).toBe(404);
    expect(told(theirs.body)).toEqual(told(nobodys.body));
  });

  it('TP-50 refuses a caller with no session', async () => {
    const ref = await bookAndPayDeposit(owner.browser, 'owner', owner.phone);

    expect((await payBalance(api.browser('vitest-nobody'), ref)).status).toBe(401);
  });

  it('TP-50 the anonymous checkout will not take a balance', async () => {
    // `D58`. The website's checkout is anonymous because `D38` gives a visitor their password at
    // the *end* of booking — by the time there is a balance there is an account, and the balance
    // is paid from it. This reveals nothing new: asking for a *deposit* on the same booking has
    // answered `deposit_already_paid` in the same place since `TP-45`.
    const ref = await bookAndPayDeposit(owner.browser, 'owner', owner.phone);
    const anonymous = api.browser('vitest-anonymous');

    const asBalance = await anonymous.call<Problem>(`/api/v1/website/bookings/${ref}/payments`, {
      method: 'POST',
      body: JSON.stringify({ choice: 'full' }),
    });

    expect(asBalance.status).toBe(409);
    expect(asBalance.body.details).toMatchObject({ problem: 'balance_needs_account' });
  });

  it('TP-50 still takes a first payment anonymously, which is what `UC-B05` needs', async () => {
    // The other half of the same ruling, and the one a careless narrowing breaks: a visitor who
    // has just booked has no account at all, so the deposit must stay reachable without one.
    const anonymous = api.browser('vitest-anonymous');
    const booking = await anonymous.call<{ ref: string }>('/api/v1/website/bookings', {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'idempotency-key': key() },
      body: JSON.stringify(
        await withQuote(anonymous, {
          programme: slug,
          date: departureDate,
          adults: 1,
          children: 0,
          infants: 0,
          singleRooms: 0,
          addons: [],
          lead: { fullName: 'Walk In', email: email('walkin'), phone: phone('3') },
          travellers: [{ fullName: 'Walk In', ageGroup: 'adult' }],
        }),
      ),
    });

    const started = await anonymous.call<{ kind: string }>(
      `/api/v1/website/bookings/${booking.body.ref}/payments`,
      { method: 'POST', body: JSON.stringify({ choice: 'deposit' }) },
    );

    expect(started.status).toBe(201);
    expect(started.body.kind).toBe('deposit');
  });
});
