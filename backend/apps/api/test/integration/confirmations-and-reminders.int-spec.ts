import { createHmac } from 'node:crypto';

import { afterAll, afterEach, beforeAll, describe, expect, it } from 'vitest';

// From its own file, not from `modules/booking/index.ts`: that file is "everything outside this
// module may use", and nothing outside it does — the job beside it is the only caller. `app.get`
// finds a provider whether or not its module exports it, so a test needs no widening of a
// module's public surface.
import { SendBalanceRemindersCommand } from '../../src/modules/booking/application/commands/send-balance-reminders.command.js';
import { FakeGateway } from '../../src/modules/payments/index.js';
import { withQuote } from '../setup/quote.js';
import { startApi, type Browser, type TestApi } from '../setup/test-app.js';

/**
 * `UC-B14` — confirmations and reminders (`TP-53`, test `TP-179`).
 *
 * Every message this product sends is a row written inside the transaction that owed it, so what
 * has to be checked is the **table**, not a mail server: did exactly one message appear, for the
 * right reason, in the right language, with a link built from the right environment variable.
 * No transport is configured here and none is needed — the dispatcher is `TP-103`'s and has its
 * own suite.
 *
 * It builds its own programme and departure. **An integration test may not read a seeded row**
 * (`TP-42` learned that in CI, where the database is migrated and never seeded).
 */

const run = Date.now().toString(36);
const slug = `tp53-trip-${run}`;
const DAY_MS = 86_400_000;
const BASE_MINOR = 20_000;
const DEPOSIT_PCT = 20;

/** Resend's webhook secret for this run. The endpoint refuses everything without one. */
const WEBHOOK_SECRET = 'whsec_MfKQ9r8GKYqrTwjUPD8ILPZIo2LaLaSw';

let api: TestApi;
let gateway: FakeGateway;
let reminders: SendBalanceRemindersCommand;
let programmeId: string;
let departureDate: string;
let secretBefore: string | undefined;

const leadPhone = `010${String(Date.now()).slice(-8)}`;
const email = (name: string): string => `tp53.${name}.${run}@example.invalid`;
const key = (): string => `tp53-${run}-${Math.random().toString(36).slice(2)}-0000`;

interface Created {
  ref: string;
  totalMinor: number;
}

interface Started {
  amountMinor: number;
  kind: string;
  reference: string;
}

/** Books a trip through the real endpoint. */
async function book(browser: Browser, who = 'sarah'): Promise<Created> {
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
        addons: [],
        lead: { fullName: 'Sarah Whitfield', email: email(who), phone: leadPhone },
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
/**
 * An account for one of this suite's customers, signed in, in its own browser.
 *
 * Registered **inside** the test rather than in `beforeAll`, and the order matters twice. This
 * suite's `afterEach` deletes its customers — sessions cascade with them — so an account made
 * once would have no session after the first test. And it has to come **before** anything books:
 * the first booking creates the customer itself, and registering afterwards answers `EMAIL_TAKEN`.
 */
async function signedInAs(who: string): Promise<Browser> {
  const browser = api.browser(`vitest-${who}`);
  const reply = await browser.call('/api/v1/client/auth/register', {
    method: 'POST',
    body: JSON.stringify({
      email: email(who),
      password: 'a-long-enough-password',
      phone: leadPhone,
      firstName: 'Sarah',
      lastName: 'Whitfield',
      whatsappConsent: false,
    }),
  });

  if (reply.status !== 201) throw new Error(`register failed: ${JSON.stringify(reply.body)}`);

  return browser;
}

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

const webhook = (browser: Browser, reference: string, outcome: 'succeeded' | 'failed' = 'succeeded') =>
  browser.call('/api/v1/webhooks/paymob', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: gateway.callbackFor(reference, outcome).rawBody,
  });

/** Books, pays the deposit and lets the webhook confirm it. Returns the booking. */
async function confirmed(browser: Browser, who = 'sarah') {
  const booking = await book(browser, who);
  const started = await pay(browser, booking.ref, 'deposit');
  await webhook(browser, started.body.reference);

  return booking;
}

/** Every message written about this run's bookings, oldest first. */
const outbox = () =>
  api.prisma.outboxMessage.findMany({
    where: { toEmail: { endsWith: `${run}@example.invalid` } },
    orderBy: { createdAt: 'asc' },
  });

/** Posts a delivery event to Resend's endpoint, signed the way Resend signs one. */
function deliveryEvent(browser: Browser, body: unknown, secret = WEBHOOK_SECRET) {
  const rawBody = JSON.stringify(body);
  const id = `msg_${Math.random().toString(36).slice(2)}`;
  const timestamp = String(Math.floor(Date.now() / 1000));
  const digest = createHmac('sha256', Buffer.from(secret.slice('whsec_'.length), 'base64'))
    .update(`${id}.${timestamp}.${rawBody}`)
    .digest('base64');

  return browser.call('/api/v1/webhooks/resend', {
    method: 'POST',
    headers: {
      'content-type': 'application/json',
      'svix-id': id,
      'svix-timestamp': timestamp,
      'svix-signature': `v1,${digest}`,
    },
    body: rawBody,
  });
}

beforeAll(async () => {
  // Set before the app is built: `ConfigService` reads the environment once, at construction.
  secretBefore = process.env['RESEND_WEBHOOK_SECRET'];
  process.env['RESEND_WEBHOOK_SECRET'] = WEBHOOK_SECRET;

  api = await startApi();
  gateway = api.get(FakeGateway);
  reminders = api.get(SendBalanceRemindersCommand);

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
      reminderDays: 3,
      schedule: { create: { mode: 'dates', seatsPerDeparture: 20, cutoffHours: 12, minPax: 1, maxPax: 10 } },
      departures: { create: { startDate, seats: 20, seatsSold: 0 } },
    },
    select: { id: true },
  });

  programmeId = programme.id;
});

afterEach(async () => {
  await api.prisma.outboxMessage.deleteMany({ where: { toEmail: { endsWith: `${run}@example.invalid` } } });
  // Confirming a payment now issues an invoice (`TP-371`), so this suite creates rows it did not
  // used to. `invoices` does not cascade from the booking — a numbered document outlives what it
  // was for — so it goes first, or `booking.deleteMany` fails on its foreign key.
  await api.prisma.invoice.deleteMany({ where: { booking: { programmeId } } });
  await api.prisma.paymentEvent.deleteMany({ where: { payment: { booking: { programmeId } } } });
  await api.prisma.payment.deleteMany({ where: { booking: { programmeId } } });
  // `balance_reminders` and `booking_travellers` cascade from the booking; the outbox does not,
  // because a message has to outlive the thing it was about.
  await api.prisma.booking.deleteMany({ where: { programmeId } });
  await api.prisma.customer.deleteMany({ where: { email: { endsWith: `${run}@example.invalid` } } });
  await api.prisma.customer.deleteMany({ where: { phone: `+20${leadPhone.slice(1)}` } });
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
    await api.prisma.programme.delete({ where: { id: programmeId } });
  }

  await api.prisma.outboxMessage.deleteMany({ where: { toEmail: { endsWith: `${run}@example.invalid` } } });
  await api.prisma.customer.deleteMany({ where: { email: { endsWith: `${run}@example.invalid` } } });
  await api.close();

  if (secretBefore === undefined) delete process.env['RESEND_WEBHOOK_SECRET'];
  else process.env['RESEND_WEBHOOK_SECRET'] = secretBefore;
});

describe('TP-53 the confirmation', () => {
  it('TP-53 writes one confirmation when the booking is confirmed', async () => {
    const browser = api.browser();
    const booking = await confirmed(browser);

    const messages = await outbox();

    expect(messages).toHaveLength(1);
    expect(messages[0]).toMatchObject({
      template: 'booking_confirmed',
      toEmail: email('sarah'),
      status: 'pending',
      subjectKind: 'booking',
    });
    expect(messages[0]?.payload).toMatchObject({
      reference: booking.ref,
      totalMinor: BASE_MINOR,
      paidMinor: 4_000,
      balanceMinor: 16_000,
    });
  });

  it('TP-53 links to the trip at the address the environment names', async () => {
    // The whole reason `PUBLIC_APP_URL` exists: moving the client dashboard moves this link, with
    // nothing rebuilt and no row changed.
    const browser = api.browser();
    const booking = await confirmed(browser);

    const payload = (await outbox())[0]?.payload as { tripUrl: string };

    expect(payload.tripUrl).toBe(`http://localhost:5173/trips/${booking.ref}`);
  });

  it('TP-53 writes nothing when the payment fails', async () => {
    const browser = api.browser();
    const booking = await book(browser);
    const started = await pay(browser, booking.ref, 'deposit');

    await webhook(browser, started.body.reference, 'failed');

    expect(await outbox()).toHaveLength(0);
  });

  it('TP-53 confirms once however many times the webhook arrives', async () => {
    // The reason this is a call inside the transaction and not an event handler: a redelivered
    // event would write a second row, and nothing in `outbox_messages` could stop it.
    const browser = api.browser();
    const booking = await book(browser);
    const started = await pay(browser, booking.ref, 'deposit');

    await webhook(browser, started.body.reference);
    await webhook(browser, started.body.reference);
    await webhook(browser, started.body.reference);

    expect(await outbox()).toHaveLength(1);
  });

  it('TP-53 sends a receipt for a balance payment, not a second confirmation', async () => {
    const browser = api.browser();
    // Before the booking, so the booking's lead address finds this account (see `signedInAs`).
    const account = await signedInAs('sarah');
    const booking = await confirmed(browser);

    // Through the client route, which is the only way a balance is paid now (`D58`, `TP-50`).
    await payBalance(account, booking.ref);
    await webhook(browser, await latestReference(booking.ref));

    const messages = await outbox();

    expect(messages.map((message) => message.template)).toEqual(['booking_confirmed', 'payment_receipt']);
    expect(messages[1]?.payload).toMatchObject({ amountMinor: 16_000, balanceMinor: 0, balanceDueOn: null });
  });

  it('TP-53 writes the message in the language the customer row carries', async () => {
    const browser = api.browser();
    await book(browser, 'nadia');
    await api.prisma.customer.update({ where: { email: email('nadia') }, data: { locale: 'ar' } });

    const booking = await api.prisma.booking.findFirstOrThrow({
      where: { customer: { email: email('nadia') } },
      select: { ref: true },
    });
    const started = await pay(browser, booking.ref, 'deposit');
    await webhook(browser, started.body.reference);

    expect((await outbox())[0]?.locale).toBe('ar');
  });
});

describe('TP-53 the balance reminder', () => {
  /** Puts this booking's balance date where the test needs it. */
  const balanceDueOn = (ref: string, date: string) =>
    api.prisma.booking.update({ where: { ref }, data: { balanceDueOn: new Date(`${date}T00:00:00Z`) } });

  /** The reminders written for this run, whatever else is in the outbox. */
  const remindersWritten = async () =>
    (await outbox()).filter((message) => message.template === 'balance_due');

  it('TP-53 reminds once that the balance is due soon, and not before', async () => {
    const browser = api.browser();
    const booking = await confirmed(browser);
    await balanceDueOn(booking.ref, '2027-01-10');

    // Four days out: outside a three-day window.
    expect(await reminders.run('2027-01-06')).toMatchObject({ soon: 0, due: 0 });
    expect(await remindersWritten()).toHaveLength(0);

    expect(await reminders.run('2027-01-07')).toMatchObject({ soon: 1, due: 0 });

    const written = await remindersWritten();
    expect(written).toHaveLength(1);
    expect(written[0]?.payload).toMatchObject({
      reference: booking.ref,
      kind: 'soon',
      amountMinor: 16_000,
      dueOn: '2027-01-10',
      payUrl: `http://localhost:5173/trips/${booking.ref}`,
    });
  });

  it('TP-53 never sends the same kind twice, however often the job runs', async () => {
    // The criterion in one test. The unique key on `[bookingId, kind]` is what enforces it, so
    // this is also the test that fails if the insert is ever replaced by a query.
    const browser = api.browser();
    const booking = await confirmed(browser);
    await balanceDueOn(booking.ref, '2027-01-10');

    await reminders.run('2027-01-08');
    const second = await reminders.run('2027-01-09');

    expect(second).toMatchObject({ soon: 0, alreadySent: 1 });
    expect(await remindersWritten()).toHaveLength(1);
  });

  it('TP-53 sends the due reminder as well, and each stays at one', async () => {
    const browser = api.browser();
    const booking = await confirmed(browser);
    await balanceDueOn(booking.ref, '2027-01-10');

    await reminders.run('2027-01-08');
    expect(await reminders.run('2027-01-10')).toMatchObject({ due: 1 });
    expect(await reminders.run('2027-01-11')).toMatchObject({ due: 0, alreadySent: 1 });

    const written = await remindersWritten();
    expect(written.map((message) => (message.payload as { kind: string }).kind)).toEqual(['soon', 'due']);

    const rows = await api.prisma.balanceReminder.findMany({
      where: { booking: { ref: booking.ref } },
      select: { kind: true, amountMinor: true },
    });
    expect(rows).toHaveLength(2);
    expect(rows.every((row) => row.amountMinor === 16_000)).toBe(true);
  });

  it('TP-53 reminds nobody who has paid in full', async () => {
    const browser = api.browser();
    const booking = await book(browser);
    const started = await pay(browser, booking.ref, 'full');
    await webhook(browser, started.body.reference);
    await balanceDueOn(booking.ref, '2027-01-10');

    expect(await reminders.run('2027-01-10')).toMatchObject({ soon: 0, due: 0 });
    expect(await remindersWritten()).toHaveLength(0);
  });

  it('TP-53 reminds nobody whose booking was never confirmed', async () => {
    const browser = api.browser();
    const booking = await book(browser);
    await pay(browser, booking.ref, 'deposit');
    await balanceDueOn(booking.ref, '2027-01-10');

    // `pending_payment`: they owe a deposit, not a balance, and `UC-J01` is what deals with them.
    expect(await reminders.run('2027-01-10')).toMatchObject({ considered: 0 });
    expect(await remindersWritten()).toHaveLength(0);
  });
});

describe('TP-53 a bounce', () => {
  /** Marks this run's one message as sent, the way the dispatcher does. */
  const sent = async (providerMessageId: string) => {
    const [message] = await outbox();
    if (!message) throw new Error('nothing in the outbox to bounce');

    await api.prisma.outboxMessage.update({
      where: { id: message.id },
      data: { status: 'sent', sentAt: new Date(), providerMessageId },
    });

    return message.id;
  };

  const bounce = (emailId: string) => ({
    type: 'email.bounced',
    data: { email_id: emailId, bounce: { type: 'Permanent', subType: 'General' } },
  });

  it('TP-53 records a bounce against the message it belongs to', async () => {
    const browser = api.browser();
    await confirmed(browser);
    const id = await sent(`re_${run}_1`);

    expect((await deliveryEvent(browser, bounce(`re_${run}_1`))).status).toBe(200);

    expect(await api.prisma.outboxMessage.findUniqueOrThrow({ where: { id } })).toMatchObject({
      status: 'bounced',
      lastError: 'bounce:Permanent/General',
    });
  });

  it('TP-53 refuses an unsigned callback and changes nothing', async () => {
    // Nobody is authenticated here. Without the signature, anybody on the internet could mark a
    // customer's address dead and silence every email they are owed.
    const browser = api.browser();
    await confirmed(browser);
    const id = await sent(`re_${run}_2`);

    const reply = await browser.call('/api/v1/webhooks/resend', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(bounce(`re_${run}_2`)),
    });

    expect(reply.status).toBe(403);
    expect((await api.prisma.outboxMessage.findUniqueOrThrow({ where: { id } })).status).toBe('sent');
  });

  it('TP-53 refuses a callback signed with the wrong secret', async () => {
    const browser = api.browser();
    await confirmed(browser);
    const id = await sent(`re_${run}_3`);

    const reply = await deliveryEvent(
      browser,
      bounce(`re_${run}_3`),
      'whsec_AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA',
    );

    expect(reply.status).toBe(403);
    expect((await api.prisma.outboxMessage.findUniqueOrThrow({ where: { id } })).status).toBe('sent');
  });

  it('TP-53 answers 200 to an event it does not act on, so the provider stops retrying', async () => {
    const browser = api.browser();
    await confirmed(browser);
    const id = await sent(`re_${run}_4`);

    const reply = await deliveryEvent(browser, {
      type: 'email.delivered',
      data: { email_id: `re_${run}_4` },
    });

    expect(reply.status).toBe(200);
    expect((await api.prisma.outboxMessage.findUniqueOrThrow({ where: { id } })).status).toBe('sent');
  });

  it('TP-53 answers 200 to a bounce about a message it has no record of', async () => {
    // Two environments sharing one Resend account is the ordinary cause. A 500 would make Resend
    // retry a callback nothing can ever act on, for ever.
    expect((await deliveryEvent(api.browser(), bounce('re_not_ours'))).status).toBe(200);
  });

  it('TP-53 records the same bounce twice as one bounce', async () => {
    const browser = api.browser();
    await confirmed(browser);
    const id = await sent(`re_${run}_5`);

    await deliveryEvent(browser, bounce(`re_${run}_5`));
    await deliveryEvent(browser, bounce(`re_${run}_5`));

    expect((await api.prisma.outboxMessage.findUniqueOrThrow({ where: { id } })).status).toBe('bounced');
  });
});
