import { afterAll, afterEach, beforeAll, describe, expect, it } from 'vitest';

import { FakeGateway } from '../../src/modules/payments/index.js';
import { withQuote } from '../setup/quote.js';
import { startApi, type Browser, type TestApi } from '../setup/test-app.js';

/**
 * `UC-B05` — pay the deposit or the full amount (`TP-45`, test `TP-316`).
 *
 * The end of the road: a booking made through `POST /bookings`, paid through
 * `POST /bookings/:ref/payments`, and confirmed by the webhook. Every step is the real
 * endpoint; only the provider behind the port is the fake (`D28`).
 *
 * This is what closes **`TP-41`'s first acceptance criterion** — *"a booking … is created and
 * confirmed after the payment webhook"* — which `TP-41` could only do half of.
 */

const run = Date.now().toString(36);
const slug = `tp45-trip-${run}`;
const DAY_MS = 86_400_000;
const BASE_MINOR = 20_000;
const DEPOSIT_PCT = 20;

let api: TestApi;
let gateway: FakeGateway;
let programmeId: string;
let departureDate: string;

const leadPhone = `010${String(Date.now()).slice(-8)}`;
const email = (name: string): string => `tp45.${name}.${run}@example.invalid`;
const key = (): string => `tp45-${run}-${Math.random().toString(36).slice(2)}-0000`;

interface Created {
  ref: string;
  status: string;
  totalMinor: number;
  depositMinor: number;
}

interface Started {
  checkoutUrl: string;
  amountMinor: number;
  kind: string;
  reference: string;
}

interface Status {
  ref: string;
  status: string;
  paymentStatus: string;
  paidMinor: number;
  outstandingMinor: number;
  lastAttempt: string | null;
}

const bookingBody = (): Record<string, unknown> => ({
  programme: slug,
  date: departureDate,
  adults: 1,
  children: 0,
  infants: 0,
  singleRooms: 0,
  addons: [],
  lead: { fullName: 'Sarah Whitfield', email: email('sarah'), phone: leadPhone },
  travellers: [{ fullName: 'Sarah Whitfield', ageGroup: 'adult' }],
});

/** Books a trip through the real endpoint and returns its reference. */
async function book(browser: Browser): Promise<Created> {
  const reply = await browser.call<Created>('/api/v1/website/bookings', {
    method: 'POST',
    headers: { 'content-type': 'application/json', 'idempotency-key': key() },
    body: JSON.stringify(await withQuote(browser, bookingBody())),
  });

  if (reply.status !== 201) throw new Error(`booking failed: ${JSON.stringify(reply.body)}`);

  return reply.body;
}

const pay = (browser: Browser, ref: string, choice: 'deposit' | 'full') =>
  browser.call<Started & { code?: string }>(`/api/v1/website/bookings/${ref}/payments`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ choice }),
  });

const statusOf = (browser: Browser, ref: string) =>
  browser.call<Status>(`/api/v1/website/bookings/${ref}/payments`);

/** What the provider sends back when the payment goes through, or does not. */
const webhook = (browser: Browser, reference: string, outcome: 'succeeded' | 'failed' = 'succeeded') =>
  browser.call('/api/v1/webhooks/paymob', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: gateway.callbackFor(reference, outcome).rawBody,
  });

beforeAll(async () => {
  api = await startApi();
  gateway = api.get(FakeGateway);

  const type = await api.prisma.programmeType.upsert({
    where: { code: 'day' },
    update: {},
    create: { code: 'day', name: { en: 'Day trip', ar: 'رحلة يوم' } },
  });

  const day = new Date(Date.now() + 25 * DAY_MS);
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
      schedule: { create: { mode: 'dates', seatsPerDeparture: 20, cutoffHours: 12, minPax: 1, maxPax: 10 } },
      departures: { create: { startDate, seats: 20, seatsSold: 0 } },
    },
    select: { id: true },
  });

  programmeId = programme.id;
});

afterEach(async () => {
  // Confirming a payment now writes a message into the outbox (`TP-53`), so this suite creates
  // rows it did not used to. Left behind they are a `pending` message that `email-outbox`'s
  // dispatcher claims — it claims everything that is due, by design — which made its counts
  // depend on which files had run first. **A suite cleans up what it creates**, outbox rows
  // included.
  await api.prisma.outboxMessage.deleteMany({
    where: { toEmail: { endsWith: `${run}@example.invalid` } },
  });
  // Confirming a payment now issues an invoice (`TP-371`), so this suite creates rows it did not
  // used to. `invoices` does not cascade from the booking — a numbered document outlives what it
  // was for — so it goes first, or `booking.deleteMany` fails on its foreign key.
  await api.prisma.invoice.deleteMany({ where: { booking: { programmeId } } });
  await api.prisma.paymentEvent.deleteMany({ where: { payment: { booking: { programmeId } } } });
  await api.prisma.payment.deleteMany({ where: { booking: { programmeId } } });
  await api.prisma.booking.deleteMany({ where: { programmeId } });
  await api.prisma.customer.deleteMany({ where: { email: { endsWith: `${run}@example.invalid` } } });
  await api.prisma.customer.deleteMany({ where: { phone: `+20${leadPhone.slice(1)}` } });
  await api.prisma.departure.updateMany({ where: { programmeId }, data: { seatsSold: 0 } });
  await api.prisma.idempotencyKey.deleteMany({ where: { idemKey: { contains: run } } });
});

afterAll(async () => {
  await api.prisma.outboxMessage.deleteMany({
    where: { toEmail: { endsWith: `${run}@example.invalid` } },
  });

  if (programmeId) {
    await api.prisma.invoice.deleteMany({ where: { booking: { programmeId } } });
    await api.prisma.paymentEvent.deleteMany({ where: { payment: { booking: { programmeId } } } });
    await api.prisma.payment.deleteMany({ where: { booking: { programmeId } } });
    await api.prisma.booking.deleteMany({ where: { programmeId } });
    await api.prisma.departure.deleteMany({ where: { programmeId } });
    await api.prisma.programme.delete({ where: { id: programmeId } });
  }

  await api.prisma.customer.deleteMany({ where: { email: { endsWith: `${run}@example.invalid` } } });
  await api.close();
});

describe('TP-45 choosing what to pay', () => {
  it('TP-45 charges the programme default of 20 per cent for a deposit', async () => {
    const browser = api.browser();
    const booking = await book(browser);

    const started = await pay(browser, booking.ref, 'deposit');

    expect(started.status).toBe(201);
    expect(started.body).toMatchObject({ amountMinor: 4_000, kind: 'deposit' });
    expect(started.body.checkoutUrl).toContain('://');
  });

  it('TP-45 charges everything when the full amount is chosen', async () => {
    const browser = api.browser();
    const booking = await book(browser);

    expect((await pay(browser, booking.ref, 'full')).body).toMatchObject({
      amountMinor: BASE_MINOR,
      kind: 'full',
    });
  });

  it('TP-45 takes no amount from the caller', async () => {
    // `D7`. Nothing in the body is a figure, and nothing a caller adds becomes one.
    const browser = api.browser();
    const booking = await book(browser);

    const reply = await browser.call<Started>(`/api/v1/website/bookings/${booking.ref}/payments`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ choice: 'deposit', amountMinor: 1, totalMinor: 1 }),
    });

    expect(reply.body.amountMinor).toBe(4_000);
  });

  it('TP-45 moves the booking to pending_payment and never to confirmed', async () => {
    // `D31 §2`: only a payment event confirms. Starting a payment is not one.
    const browser = api.browser();
    const booking = await book(browser);

    await pay(browser, booking.ref, 'deposit');

    expect((await statusOf(browser, booking.ref)).body).toMatchObject({
      status: 'pending_payment',
      paymentStatus: 'awaiting',
      paidMinor: 0,
      lastAttempt: 'pending',
    });
  });

  it('TP-45 refuses a reference that does not exist', async () => {
    expect((await pay(api.browser(), 'TP-ZZZZ-9999', 'deposit')).status).toBe(404);
  });
});

describe('TP-45 the webhook confirms it', () => {
  it('TP-45 confirms the booking once the provider reports success', async () => {
    // `TP-41`'s first acceptance criterion, end to end: booked, paid, confirmed by a webhook.
    const browser = api.browser();
    const booking = await book(browser);
    const started = await pay(browser, booking.ref, 'deposit');

    expect((await webhook(browser, started.body.reference)).status).toBe(200);

    expect((await statusOf(browser, booking.ref)).body).toMatchObject({
      status: 'confirmed',
      paymentStatus: 'deposit_paid',
      paidMinor: 4_000,
      outstandingMinor: 16_000,
      lastAttempt: 'succeeded',
    });
  });

  it('TP-45 marks it paid in full when the whole amount goes through', async () => {
    const browser = api.browser();
    const booking = await book(browser);
    const started = await pay(browser, booking.ref, 'full');

    await webhook(browser, started.body.reference);

    expect((await statusOf(browser, booking.ref)).body).toMatchObject({
      status: 'confirmed',
      paymentStatus: 'paid',
      outstandingMinor: 0,
    });
  });

  it('TP-45 ignores a repeated webhook', async () => {
    // The fourth criterion. `TP-101` owns the rule; this checks it from the visitor's side.
    const browser = api.browser();
    const booking = await book(browser);
    const started = await pay(browser, booking.ref, 'deposit');

    await webhook(browser, started.body.reference);
    await webhook(browser, started.body.reference);

    expect((await statusOf(browser, booking.ref)).body.paidMinor).toBe(4_000);
  });
});

describe('TP-45 when the payment fails', () => {
  it('TP-45 leaves the booking payable and says the attempt failed', async () => {
    const browser = api.browser();
    const booking = await book(browser);
    const started = await pay(browser, booking.ref, 'deposit');

    await webhook(browser, started.body.reference, 'failed');

    const status = await statusOf(browser, booking.ref);
    expect(status.body).toMatchObject({
      status: 'pending_payment',
      paidMinor: 0,
      lastAttempt: 'failed',
    });
  });

  it('TP-45 lets the visitor try again, as a new attempt', async () => {
    // "can retry" — and a retry is a new `Payment` row, because a declined card does not
    // un-ask for the money and `failed` is final (`TP-370`).
    const browser = api.browser();
    const booking = await book(browser);
    const first = await pay(browser, booking.ref, 'deposit');
    await webhook(browser, first.body.reference, 'failed');

    const second = await pay(browser, booking.ref, 'deposit');
    expect(second.status).toBe(201);
    expect(second.body.reference).not.toBe(first.body.reference);

    await webhook(browser, second.body.reference);

    expect((await statusOf(browser, booking.ref)).body).toMatchObject({
      status: 'confirmed',
      paidMinor: 4_000,
    });
  });
});

describe('TP-45 what it refuses', () => {
  it('TP-45 offers the deposit only once', async () => {
    const browser = api.browser();
    const booking = await book(browser);
    const started = await pay(browser, booking.ref, 'deposit');
    await webhook(browser, started.body.reference);

    const again = await pay(browser, booking.ref, 'deposit');

    expect(again.status).toBe(409);
    expect(again.body.code).toBe('BOOKING_STATE_INVALID');
  });

  it('TP-50 sends the rest of the money to the account that owes it', async () => {
    // **This route used to take the balance and no longer does** (`D58`, `TP-50`). It is the
    // anonymous checkout, and it is anonymous for one reason: `D38` gives a visitor their
    // password at the *end* of booking, so there is nobody to sign in as when the deposit falls
    // due. By the time there is a balance there is an account, and `D55` has already ruled that a
    // booking is reached by reference **and** customer.
    //
    // What this test used to assert — that the rest is charged as a `balance` and that the
    // webhook credits it and marks the booking paid — is `pay-the-balance.int-spec.ts` now,
    // through `POST /api/v1/client/trips/:ref/payments`. It is asserted there against the same
    // figures, so nothing was dropped; only the front door moved.
    const browser = api.browser();
    const booking = await book(browser);
    const started = await pay(browser, booking.ref, 'deposit');
    await webhook(browser, started.body.reference);

    const asBalance = await pay(browser, booking.ref, 'full');

    expect(asBalance.status).toBe(409);
    expect(asBalance.body.code).toBe('BOOKING_STATE_INVALID');
  });

  it('TP-45 refuses a booking that is paid in full', async () => {
    const browser = api.browser();
    const booking = await book(browser);
    const started = await pay(browser, booking.ref, 'full');
    await webhook(browser, started.body.reference);

    expect((await pay(browser, booking.ref, 'full')).status).toBe(409);
  });
});
