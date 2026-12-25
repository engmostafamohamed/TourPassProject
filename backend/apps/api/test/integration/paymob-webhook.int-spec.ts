import { afterAll, afterEach, beforeAll, describe, expect, it } from 'vitest';

import { FakeGateway, HandleWebhookCommand } from '../../src/modules/payments/index.js';
import { startApi, type TestApi } from '../setup/test-app.js';

/**
 * The payment webhook (`TP-101`, test `TP-101`).
 *
 * *"Done when: HMAC is verified, every event is stored in `PaymentEvent` before it runs, and a
 * repeated event id is ignored."* All three are claims about rows and about a real HTTP request
 * arriving with a real body, so none of them can be shown by a unit test.
 *
 * The gateway here is the **fake** — `PAYMENT_GATEWAY` defaults to it and `D28` says every test
 * uses it. Its signature check is deliberately trivial; what Paymob's real one does is covered
 * by `paymob-hmac.spec.ts` and `paymob.gateway.spec.ts`. What this file covers is everything
 * *after* the signature: the event row, the repeat, the booking.
 */

const WEBHOOK = '/api/v1/webhooks/paymob';

const run = Date.now().toString(36);
const slug = `tp101-trip-${run}`;
const DAY_MS = 86_400_000;
const TOTAL_MINOR = 20_000;
const DEPOSIT_MINOR = 4_000;

let api: TestApi;
let gateway: FakeGateway;
let handleWebhook: HandleWebhookCommand;
let programmeId: string;
let customerId: string;
let bookingId: string;
let paymentId: string;

/** Unique per run: `Payment.idempotencyKey` is unique and is what a callback is matched by. */
const reference = (suffix: string): string => `TP101-${run}-${suffix}`;

const post = async (body: string, query = '') =>
  api.browser().call<{ received?: true; code?: string }>(`${WEBHOOK}${query}`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body,
  });

beforeAll(async () => {
  api = await startApi();
  gateway = api.get(FakeGateway);
  handleWebhook = api.get(HandleWebhookCommand);

  const type = await api.prisma.programmeType.upsert({
    where: { code: 'day' },
    update: {},
    create: { code: 'day', name: { en: 'Day trip', ar: 'رحلة يوم' } },
  });

  const day = new Date(Date.now() + 15 * DAY_MS);
  const programme = await api.prisma.programme.create({
    data: {
      slug,
      typeId: type.id,
      status: 'published',
      title: { en: 'A trip that exists only for this test', ar: 'رحلة للاختبار' },
      days: 1,
      nights: 0,
      basePriceMinor: TOTAL_MINOR,
      currency: 'USD',
      departures: {
        create: {
          startDate: new Date(Date.UTC(day.getUTCFullYear(), day.getUTCMonth(), day.getUTCDate())),
          seats: 10,
          seatsSold: 1,
        },
      },
    },
    select: { id: true },
  });

  programmeId = programme.id;

  const customer = await api.prisma.customer.create({
    data: {
      email: `tp101.${run}@example.invalid`,
      firstName: 'Nour',
      lastName: 'Hassan',
      passwordHash: '!',
    },
    select: { id: true },
  });

  customerId = customer.id;
});

/** A fresh booking and a fresh pending payment before each case. */
async function arrangeBooking(suffix: string, amountMinor = DEPOSIT_MINOR): Promise<string> {
  const ref = reference(suffix);
  const start = new Date(Date.now() + 15 * DAY_MS);

  const booking = await api.prisma.booking.create({
    data: {
      ref: `TP-T101-${Math.floor(1000 + Math.random() * 8999)}`,
      customerId,
      programmeId,
      startDate: start,
      endDate: start,
      adults: 1,
      status: 'pending_payment',
      paymentStatus: 'awaiting',
      totalMinor: TOTAL_MINOR,
      currency: 'USD',
      priceSnapshot: {},
      policySnapshot: {},
      heldUntil: new Date(Date.now() + DAY_MS),
    },
    select: { id: true },
  });

  bookingId = booking.id;

  const payment = await api.prisma.payment.create({
    data: {
      bookingId: booking.id,
      customerId,
      kind: 'deposit',
      method: 'card',
      status: 'pending',
      amountMinor,
      currency: 'USD',
      // How a callback finds its payment: the reference we gave the provider.
      idempotencyKey: ref,
    },
    select: { id: true },
  });

  paymentId = payment.id;

  // Teach the fake about this reference so it can build a callback for it.
  await gateway.createIntent({
    reference: ref,
    amount: { amountMinor, currency: 'USD' },
    payer: { firstName: 'Nour', lastName: 'Hassan', email: 'n@example.invalid', phone: '+201001234567' },
    lines: [{ name: 'Deposit', amountMinor, quantity: 1 }],
    notificationUrl: 'https://api.tourpass.invalid/api/v1/webhooks/paymob',
    returnUrl: 'https://tourpass.invalid/return',
  });

  return ref;
}

afterEach(async () => {
  await api.prisma.outboxMessage.deleteMany({ where: { toEmail: `tp101.${run}@example.invalid` } });
  // Confirming a payment now issues an invoice (`TP-371`), so this suite creates rows it did not
  // used to. `invoices` does not cascade from the booking — a numbered document outlives what it
  // was for — so it goes first, or `booking.deleteMany` fails on its foreign key.
  await api.prisma.invoice.deleteMany({ where: { customerId } });
  await api.prisma.paymentEvent.deleteMany({ where: { payment: { customerId } } });
  await api.prisma.payment.deleteMany({ where: { customerId } });
  await api.prisma.booking.deleteMany({ where: { customerId } });
});

afterAll(async () => {
  // Confirming a payment now writes a message into the outbox (`TP-53`), so this suite creates
  // rows it did not used to. Left behind they are a `pending` message that `email-outbox`'s
  // dispatcher claims — it claims everything due, by design — which made that suite's counts
  // depend on which files had run first. **A suite cleans up what it creates.**
  await api.prisma.outboxMessage.deleteMany({ where: { toEmail: `tp101.${run}@example.invalid` } });

  if (programmeId) {
    await api.prisma.invoice.deleteMany({ where: { customerId } });
    await api.prisma.paymentEvent.deleteMany({ where: { payment: { customerId } } });
    await api.prisma.payment.deleteMany({ where: { customerId } });
    await api.prisma.booking.deleteMany({ where: { customerId } });
    await api.prisma.departure.deleteMany({ where: { programmeId } });
    await api.prisma.programme.delete({ where: { id: programmeId } });
    await api.prisma.customer.delete({ where: { id: customerId } });
  }

  await api.close();
});

describe('TP-101 a payment that worked', () => {
  it('TP-101 stores the event, marks the payment, and confirms the booking', async () => {
    const ref = await arrangeBooking('ok');
    const callback = gateway.callbackFor(ref);

    const reply = await post(callback.rawBody);
    expect(reply.status).toBe(200);

    const event = await api.prisma.paymentEvent.findFirstOrThrow({
      where: { paymentId },
      select: { signatureValid: true, processedAt: true, payload: true },
    });

    // Stored *before* it ran, and marked processed after — so a crash halfway leaves evidence
    // that something arrived rather than nothing at all.
    expect(event.signatureValid).toBe(true);
    expect(event.processedAt).not.toBeNull();
    expect(event.payload).toMatchObject({ type: 'TRANSACTION' });

    expect(await api.prisma.payment.findUniqueOrThrow({ where: { id: paymentId } })).toMatchObject({
      status: 'succeeded',
    });

    const booking = await api.prisma.booking.findUniqueOrThrow({ where: { id: bookingId } });
    expect(booking.status).toBe('confirmed');
    // A deposit is not the whole price.
    expect(booking.paymentStatus).toBe('deposit_paid');
    expect(booking.paidMinor).toBe(DEPOSIT_MINOR);
    // The seats are bought, so the hold is over — or `UC-J01` would release a confirmed booking.
    expect(booking.heldUntil).toBeNull();
  });

  it('TP-101 marks it fully paid when the payment covers the whole price', async () => {
    const ref = await arrangeBooking('full', TOTAL_MINOR);

    await post(gateway.callbackFor(ref).rawBody);

    expect(await api.prisma.booking.findUniqueOrThrow({ where: { id: bookingId } })).toMatchObject({
      paymentStatus: 'paid',
      paidMinor: TOTAL_MINOR,
    });
  });
});

describe('TP-101 the same callback twice', () => {
  it('TP-101 acts once and answers 200 both times', async () => {
    const ref = await arrangeBooking('repeat');
    const callback = gateway.callbackFor(ref);

    const first = await post(callback.rawBody);
    const second = await post(callback.rawBody);

    // 200 both times: anything else and the provider retries for ever. From Paymob's side the
    // second delivery *was* handled — by the first.
    expect(first.status).toBe(200);
    expect(second.status).toBe(200);

    expect(await api.prisma.paymentEvent.count({ where: { paymentId } })).toBe(1);
  });

  it('TP-101 does not add the money twice', async () => {
    const ref = await arrangeBooking('repeat-money');
    const callback = gateway.callbackFor(ref);

    await post(callback.rawBody);
    await post(callback.rawBody);

    // The reason the rule exists. Without it the second delivery adds the deposit again and
    // the booking reads as paid twice over.
    expect(await api.prisma.booking.findUniqueOrThrow({ where: { id: bookingId } })).toMatchObject({
      paidMinor: DEPOSIT_MINOR,
      paymentStatus: 'deposit_paid',
    });
  });

  it('TP-101 survives several deliveries arriving at the same moment', async () => {
    // A provider retrying while the first is still in flight. **The unique index is what has to
    // decide this** — a `findUnique` before the insert passes two requests that both looked and
    // both saw nothing.
    //
    // Six at once, over eight rounds. Checked by replacing the insert-and-catch with
    // query-then-insert: two racers and one round passed the broken version every time, and
    // this fails it. The same shape of hole `TP-99` found in its own two-racer test.
    for (let round = 0; round < 8; round += 1) {
      const ref = await arrangeBooking(`race-${String(round)}`);
      const callback = gateway.callbackFor(ref);

      // The **command**, not the endpoint. Six HTTP requests do not overlap: Node answers them
      // one after another and each transaction commits before the next one looks, so the race
      // never happens and a query-then-insert version passes. Calling the command directly is
      // what opens six transactions at once — the same technique `TP-99` needed for its lock.
      const results = await Promise.allSettled(Array.from({ length: 6 }, () => handleWebhook.run(callback)));

      expect(results.filter((result) => result.status === 'rejected')).toHaveLength(0);
      expect(results.filter((result) => result.status === 'fulfilled' && result.value.handled)).toHaveLength(
        1,
      );
      expect(await api.prisma.paymentEvent.count({ where: { paymentId } })).toBe(1);
      expect(await api.prisma.booking.findUniqueOrThrow({ where: { id: bookingId } })).toMatchObject({
        paidMinor: DEPOSIT_MINOR,
      });

      await api.prisma.invoice.deleteMany({ where: { customerId } });
      await api.prisma.paymentEvent.deleteMany({ where: { payment: { customerId } } });
      await api.prisma.payment.deleteMany({ where: { customerId } });
      await api.prisma.booking.deleteMany({ where: { customerId } });
    }
  });
});

describe('TP-101 a payment that was declined', () => {
  it('TP-101 marks the payment failed and leaves the booking where it was', async () => {
    const ref = await arrangeBooking('declined');

    await post(gateway.callbackFor(ref, 'failed').rawBody);

    expect(await api.prisma.payment.findUniqueOrThrow({ where: { id: paymentId } })).toMatchObject({
      status: 'failed',
    });

    // `D31 §2`, read out of the seed: all four bookings with a failed payment sit in
    // `pending_payment`. A declined card does not un-ask for the money; a retry is a new row.
    const booking = await api.prisma.booking.findUniqueOrThrow({ where: { id: bookingId } });
    expect(booking.status).toBe('pending_payment');
    expect(booking.paidMinor).toBe(0);
  });

  it('TP-101 refuses a provider that reports success after reporting failure', async () => {
    const ref = await arrangeBooking('flip');

    await post(gateway.callbackFor(ref, 'failed').rawBody);

    // A *different* event id, so the repeat rule does not catch it — this is the state machine
    // doing its job. `failed` is final (`TP-370`).
    await api.prisma.paymentEvent.updateMany({
      where: { paymentId },
      data: { providerEventId: `fake_event_${ref}_first` },
    });

    const reply = await post(gateway.callbackFor(ref).rawBody);

    expect(reply.status).toBe(409);
    expect(reply.body.code).toBe('PAYMENT_STATE_INVALID');
  });
});

describe('TP-101 what it refuses', () => {
  it('TP-101 refuses a callback it cannot read, and writes nothing', async () => {
    await arrangeBooking('rubbish');

    const reply = await post('{"not":"a callback"}');

    expect(reply.status).toBeGreaterThanOrEqual(400);
    // A forged or malformed callback leaves no trace: otherwise `payment_events` is a table
    // anybody on the internet can write to.
    expect(await api.prisma.paymentEvent.count({ where: { paymentId } })).toBe(0);
  });

  it('TP-101 refuses a callback about a payment we have no record of', async () => {
    const stranger = JSON.stringify({
      type: 'TRANSACTION',
      obj: {
        id: 'fake_event_unknown',
        success: true,
        amount_cents: 1,
        currency: 'USD',
        order: { merchant_order_id: 'TP101-nobody-at-all' },
      },
    });

    expect((await post(stranger)).status).toBe(404);
  });

  it('TP-101 is not in any portal contract', async () => {
    // `@ApiExcludeController`. The only caller reads our `notification_url`; publishing the
    // shape of an unauthenticated endpoint is an invitation.
    const website = await api.browser().call<{ paths: Record<string, unknown> }>('/api/docs/website/json');

    expect(Object.keys(website.body.paths ?? {}).some((path) => path.includes('webhook'))).toBe(false);
  });
});
