import { afterAll, afterEach, beforeAll, describe, expect, it } from 'vitest';

import { IssueInvoiceCommand, SubmitInvoicesCommand } from '../../src/modules/invoicing/index.js';
import { FakeGateway } from '../../src/modules/payments/index.js';
import { withQuote } from '../setup/quote.js';
import { startApi, type Browser, type TestApi } from '../setup/test-app.js';

/**
 * `D31 §3` — the invoice, its number and the submission port (`TP-371`).
 *
 * Everything here needs a real database and could not be faked into saying anything true. The
 * number comes from a counter row that is **locked** inside the issuing transaction, and a lock is
 * only a lock when two transactions actually contend for it; "one invoice per booking" is a
 * partial unique index, so the only way to know it refuses is to ask twice; and a rolled-back
 * invoice leaving no hole in the sequence is a property of the transaction, not of any code that
 * could be unit-tested.
 *
 * It builds its own programme, departure and add-on. **An integration test may not read a seeded
 * row** (`TP-42` learned that in CI, where the database is migrated and never seeded).
 */

const run = Date.now().toString(36);
const slug = `tp371-trip-${run}`;
const addonCode = `tp371-guide-${run}`;
const DAY_MS = 86_400_000;
const BASE_MINOR = 20_000;
const ADDON_MINOR = 5_000;
const DEPOSIT_PCT = 20;

/** `TPI-2026-0001`, whatever year it is run in. */
const NUMBER = /^TPI-\d{4}-\d{4,}$/;

let api: TestApi;
let gateway: FakeGateway;
let issue: IssueInvoiceCommand;
let submit: SubmitInvoicesCommand;
let programmeId: string;
let addonId: string;
let departureDate: string;
/** Signed in as the customer every booking here is made for, so a balance can be paid (`TP-50`). */
let account: Browser;

const leadPhone = `010${String(Date.now()).slice(-8)}`;
const email = `tp371.${run}@example.invalid`;
const key = (): string => `tp371-${run}-${Math.random().toString(36).slice(2)}-0000`;

interface Created {
  ref: string;
  totalMinor: number;
}

interface Started {
  amountMinor: number;
  kind: string;
  reference: string;
}

/** Books a trip through the real endpoint, with or without the extra. */
async function book(browser: Browser, extras: { code: string; qty: number }[] = []): Promise<Created> {
  const reply = await browser.call<Created>('/api/v1/website/bookings', {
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
        addons: extras,
        lead: { fullName: 'Sarah Whitfield', email, phone: leadPhone },
        travellers: [{ fullName: 'Sarah Whitfield', ageGroup: 'adult' }],
      }),
    ),
  });

  if (reply.status !== 201) throw new Error(`booking failed: ${JSON.stringify(reply.body)}`);

  return reply.body;
}

const pay = (browser: Browser, ref: string, choice: 'deposit' | 'full') =>
  browser.call<Started>(`/api/v1/website/bookings/${ref}/payments`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ choice }),
  });

/**
 * The rest of the money, through the account that owes it (`D58`, `TP-50`).
 *
 * Not the website route: that one is anonymous because `D38` hands a visitor their password at
 * the *end* of booking, so it takes a **first** payment only. By the time there is a balance there
 * is an account, and this is the route that charges it.
 */
async function payBalance(browser: Browser, ref: string): Promise<void> {
  const reply = await browser.call(`/api/v1/client/trips/${ref}/payments`, { method: 'POST' });

  // Refusing quietly here is how a balance test goes on passing while nothing is paid: the next
  // callback lands on the deposit's reference, which was already handled, and the receipt simply
  // never appears.
  if (reply.status !== 201) throw new Error(`balance failed: ${JSON.stringify(reply.body)}`);
}

/** The newest payment attempt on a booking, so the callback can be aimed at it. */
async function latestReference(ref: string): Promise<string> {
  const payment = await api.prisma.payment.findFirstOrThrow({
    where: { booking: { ref } },
    orderBy: { createdAt: 'desc' },
    select: { idempotencyKey: true },
  });

  return payment.idempotencyKey ?? '';
}

const webhook = (browser: Browser, reference: string) =>
  browser.call('/api/v1/webhooks/paymob', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: gateway.callbackFor(reference, 'succeeded').rawBody,
  });

/** Books, pays the deposit and lets the webhook confirm it. */
async function confirmed(browser: Browser, extras: { code: string; qty: number }[] = []): Promise<Created> {
  const booking = await book(browser, extras);
  const started = await pay(browser, booking.ref, 'deposit');
  await webhook(browser, started.body.reference);

  return booking;
}

/** Every invoice this run's bookings have, oldest first. */
const invoices = () =>
  api.prisma.invoice.findMany({
    where: { booking: { programmeId } },
    orderBy: { createdAt: 'asc' },
    include: { lines: { orderBy: { id: 'asc' } } },
  });

const sequenceOf = (number: string): number => Number(number.split('-')[2]);

beforeAll(async () => {
  api = await startApi();
  gateway = api.get(FakeGateway);
  issue = api.get(IssueInvoiceCommand);
  submit = api.get(SubmitInvoicesCommand);

  const type = await api.prisma.programmeType.upsert({
    where: { code: 'package' },
    update: {},
    create: { code: 'package', name: { en: 'Package', ar: 'باقة' } },
  });

  const day = new Date(Date.now() + 45 * DAY_MS);
  const startDate = new Date(Date.UTC(day.getUTCFullYear(), day.getUTCMonth(), day.getUTCDate()));
  departureDate = startDate.toISOString().slice(0, 10);

  const addon = await api.prisma.addon.create({
    data: {
      code: addonCode,
      kind: 'guide',
      unit: 'per_group',
      priceMinor: ADDON_MINOR,
      costMinor: 1_200,
      name: { en: 'A private guide', ar: 'مرشد خاص' },
      allCities: true,
    },
    select: { id: true },
  });
  addonId = addon.id;

  const programme = await api.prisma.programme.create({
    data: {
      slug,
      typeId: type.id,
      status: 'published',
      title: { en: 'Three days that exist only for this test', ar: 'ثلاثة أيام للاختبار' },
      days: 3,
      nights: 2,
      basePriceMinor: BASE_MINOR,
      currency: 'USD',
      depositPct: DEPOSIT_PCT,
      balanceDueDays: 14,
      schedule: { create: { mode: 'dates', seatsPerDeparture: 40, cutoffHours: 12, minPax: 1, maxPax: 10 } },
      departures: { create: { startDate, seats: 40, seatsSold: 0 } },
      addons: { create: { addonId: addon.id, selectedByDefault: false, locked: false } },
    },
    select: { id: true },
  });

  programmeId = programme.id;

  // Registered **before** anything books, so every booking's lead address finds this account and
  // the balance can be paid from it (`D58`). Registering afterwards would answer `EMAIL_TAKEN`:
  // the first booking already creates the customer.
  account = api.browser('vitest-account');
  const registered = await account.call('/api/v1/client/auth/register', {
    method: 'POST',
    body: JSON.stringify({
      email,
      password: 'a-long-enough-password',
      phone: leadPhone,
      firstName: 'Sarah',
      lastName: 'Whitfield',
      whatsappConsent: false,
    }),
  });

  if (registered.status !== 201) throw new Error(`register failed: ${JSON.stringify(registered.body)}`);
});

afterEach(async () => {
  await api.prisma.outboxMessage.deleteMany({ where: { toEmail: email } });
  await api.prisma.invoice.deleteMany({ where: { booking: { programmeId } } });
  await api.prisma.paymentEvent.deleteMany({ where: { payment: { booking: { programmeId } } } });
  await api.prisma.payment.deleteMany({ where: { booking: { programmeId } } });
  await api.prisma.booking.deleteMany({ where: { programmeId } });
  await api.prisma.departure.updateMany({ where: { programmeId }, data: { seatsSold: 0 } });
  await api.prisma.idempotencyKey.deleteMany({ where: { idemKey: { contains: run } } });
});

afterAll(async () => {
  if (programmeId) {
    await api.prisma.invoice.deleteMany({ where: { booking: { programmeId } } });
    await api.prisma.paymentEvent.deleteMany({ where: { payment: { booking: { programmeId } } } });
    await api.prisma.payment.deleteMany({ where: { booking: { programmeId } } });
    await api.prisma.booking.deleteMany({ where: { programmeId } });
    await api.prisma.departure.deleteMany({ where: { programmeId } });
    await api.prisma.programmeAddon.deleteMany({ where: { programmeId } });
    await api.prisma.programme.delete({ where: { id: programmeId } });
  }
  if (addonId) await api.prisma.addon.delete({ where: { id: addonId } });

  await api.prisma.outboxMessage.deleteMany({ where: { toEmail: email } });
  await api.prisma.customer.deleteMany({ where: { email } });
  // The counter is left exactly as it is. Its rows are the company's numbering and deleting one
  // would re-issue numbers that have already been on a document.
  await api.close();
});

describe('TP-371 issuing', () => {
  it('TP-371 issues one numbered invoice when the booking is confirmed', async () => {
    const browser = api.browser();
    const booking = await confirmed(browser);

    const [invoice] = await invoices();

    expect(invoice).toMatchObject({
      kind: 'invoice',
      currency: 'USD',
      subtotalMinor: BASE_MINOR,
      vatMinor: 0,
      totalMinor: BASE_MINOR,
      // Issued, and not yet handed to anybody. That is two different facts and the job below is
      // what changes the second one.
      submittedAt: null,
      submissionId: null,
    });
    expect(invoice?.number).toMatch(NUMBER);

    // It is this booking's invoice, and the customer's. Both are columns somebody could have
    // filled from the wrong row.
    const row = await api.prisma.booking.findUniqueOrThrow({
      where: { ref: booking.ref },
      select: { id: true, customerId: true },
    });

    expect(invoice?.bookingId).toBe(row.id);
    expect(invoice?.customerId).toBe(row.customerId);
  });

  it('TP-371 bills the trip and each extra on its own line, adding up to the booking', async () => {
    const browser = api.browser();
    const booking = await confirmed(browser, [{ code: addonCode, qty: 1 }]);

    const [invoice] = await invoices();
    const lines = invoice?.lines ?? [];

    expect(lines).toHaveLength(2);
    expect(lines[1]).toMatchObject({ qty: 1, unitMinor: ADDON_MINOR, totalMinor: ADDON_MINOR });
    expect(lines.reduce((sum, line) => sum + line.totalMinor, 0)).toBe(booking.totalMinor);
    expect(invoice?.totalMinor).toBe(booking.totalMinor);
  });

  it('TP-371 invoices a booking once, not once per payment', async () => {
    // The prototype's own rule — "one per booking" (`invoice-kit.js`) — and the reason the
    // balance gets a receipt instead. A second "invoice" for money against a sale already
    // invoiced would double the company's reported revenue.
    const browser = api.browser();
    const booking = await confirmed(browser);
    // Through the client route, which is the only way a balance is paid now (`D58`, `TP-50`).
    await payBalance(account, booking.ref);
    await webhook(browser, await latestReference(booking.ref));

    const rows = await invoices();
    const messages = await api.prisma.outboxMessage.findMany({
      where: { toEmail: email },
      orderBy: { createdAt: 'asc' },
    });

    expect(rows).toHaveLength(1);
    expect(messages.map((message) => message.template)).toEqual(['booking_confirmed', 'payment_receipt']);
  });

  it('TP-371 puts the number on the confirmation email', async () => {
    // `TP-45`'s second criterion, which has been open since 2026-12-18.
    const browser = api.browser();
    await confirmed(browser);

    const [invoice] = await invoices();
    const [message] = await api.prisma.outboxMessage.findMany({ where: { toEmail: email } });

    expect(message?.template).toBe('booking_confirmed');
    expect(message?.payload).toMatchObject({ invoiceNumber: invoice?.number });
  });

  it('TP-371 refuses a second invoice for the same booking', async () => {
    const browser = api.browser();
    const booking = await confirmed(browser);
    const row = await api.prisma.booking.findUniqueOrThrow({
      where: { ref: booking.ref },
      select: { id: true },
    });

    // `invoices_one_per_booking_idx`. Nothing in the product asks twice today, so this is the
    // guarantee against the caller `TP-51` or an admin re-issue might one day be.
    await expect(api.prisma.$transaction((tx) => issue.run(tx, row.id))).rejects.toMatchObject({
      code: 'P2002',
    });
    expect(await invoices()).toHaveLength(1);
  });
});

describe('TP-371 the number', () => {
  it('TP-371 numbers the next invoice one higher', async () => {
    const browser = api.browser();
    await confirmed(browser);
    await confirmed(browser);

    const [first, second] = await invoices();

    expect(sequenceOf(second?.number ?? '')).toBe(sequenceOf(first?.number ?? '') + 1);
  });

  it('TP-371 never gives two invoices the same number, however many arrive at once', async () => {
    // **The reason the counter exists.** The prototype numbers an invoice `Math.max(...used) + 1`
    // (`invoice-kit.js`), which two simultaneous callers both read before either writes — so they
    // take the same number, and a numbering scheme that can repeat is worse than none.
    //
    // Driven through the command rather than through six webhooks on purpose: `TP-101` measured
    // that HTTP requests to one Node process **do not overlap** the way a test intends, so a race
    // staged over HTTP passes against broken code. Six transactions opened at once do contend.
    const browser = api.browser();
    const bookings = [];
    for (let n = 0; n < 6; n += 1) bookings.push(await book(browser));

    const rows = await api.prisma.booking.findMany({
      where: { ref: { in: bookings.map((booking) => booking.ref) } },
      select: { id: true },
    });

    await Promise.all(rows.map((row) => api.prisma.$transaction((tx) => issue.run(tx, row.id))));

    const numbers = (await invoices()).map((invoice) => invoice.number);

    expect(numbers).toHaveLength(6);
    expect(new Set(numbers).size).toBe(6);
  });

  it('TP-371 leaves no hole in the sequence when an invoice is rolled back', async () => {
    // A sales-invoice sequence may not have gaps — it is the first thing an auditor counts. This
    // is why the counter is a row and not a PostgreSQL `SEQUENCE`: a sequence deliberately keeps
    // its value through a rollback, and would burn a number on every failed booking.
    const browser = api.browser();
    const first = await confirmed(browser);
    const [issued] = await invoices();

    const abandoned = await book(browser);
    const row = await api.prisma.booking.findUniqueOrThrow({
      where: { ref: abandoned.ref },
      select: { id: true },
    });

    await expect(
      api.prisma.$transaction(async (tx) => {
        await issue.run(tx, row.id);
        throw new Error('whatever else this transaction was doing failed');
      }),
    ).rejects.toThrow('whatever else');

    const after = await confirmed(browser);
    const numbers = (await invoices()).map((invoice) => invoice.number);

    expect(numbers).toHaveLength(2);
    expect(sequenceOf(numbers[1] ?? '')).toBe(sequenceOf(issued?.number ?? '') + 1);
    expect([first.ref, after.ref]).toHaveLength(2);
  });
});

describe('TP-371 the submission port', () => {
  it('TP-371 hands every issued invoice to the port and records that it went', async () => {
    const browser = api.browser();
    await confirmed(browser);

    const report = await submit.run();
    const [invoice] = await invoices();

    expect(report.failed).toBe(0);
    expect(report.submitted).toBeGreaterThanOrEqual(1);
    expect(invoice?.submittedAt).toBeInstanceOf(Date);
    // The no-op adapter of launch: nobody acknowledged it, so nothing claims they did (`D11`).
    expect(invoice?.submissionId).toBeNull();
  });

  it('TP-371 does not submit the same invoice twice', async () => {
    const browser = api.browser();
    await confirmed(browser);

    await submit.run();
    const again = await submit.run();

    expect(again).toEqual({ submitted: 0, failed: 0 });
  });

  it('TP-371 keeps the index that allows only one invoice per booking', async () => {
    // The index is written in SQL because Prisma's schema language cannot express a partial
    // unique index — so `prisma migrate dev` does not know about it and would offer to drop it.
    // This is what turns that into a red test rather than a silently lost guarantee.
    const found = await api.prisma.$queryRaw<{ indexdef: string }[]>`
      SELECT indexdef FROM pg_indexes WHERE indexname = 'invoices_one_per_booking_idx'
    `;

    expect(found).toHaveLength(1);
    expect(found[0]?.indexdef).toContain('UNIQUE');
    expect(found[0]?.indexdef).toContain('booking_id');
  });
});
