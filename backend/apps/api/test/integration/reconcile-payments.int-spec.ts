import { cairoDay, cairoDayStart } from '@tourpass/shared';
import { afterAll, afterEach, beforeAll, describe, expect, it } from 'vitest';

import {
  FakeGateway,
  ReconcilePaymentCommand,
  StalePaymentsQuery,
} from '../../src/modules/payments/index.js';
import { ReconcilePaymentsJob } from '../../src/modules/payments/jobs/reconcile-payments.job.js';
import { withQuote } from '../setup/quote.js';
import { startApi, type Browser, type TestApi } from '../setup/test-app.js';

/**
 * `UC-J05` — reconcile payments with Paymob (`TP-80`, test `TP-255`).
 *
 * Every claim here is one a unit test cannot make. That a booking is really confirmed by an
 * inquiry is a claim about three tables; that the provider's own figure is what lands in
 * `paid_minor` is a claim about a column; and that a difference is **flagged for Finance** is a
 * claim about a row in `audit_log`, which is where this story decided the flag goes (`TP-461`
 * built the writer the day before).
 *
 * It builds its own programme, departure, bookings and payments and deletes them again. An
 * integration test may not read a seeded row — `TP-42` landed on `main` red for exactly that,
 * because CI migrates an empty database and never seeds it.
 *
 * **One thing it cannot keep to itself**, the same as `expire-holds.int-spec.ts`: the job reads
 * every unanswered payment in the database, not only this file's. It costs nothing, because the
 * seed writes no `idempotencyKey` at all and both the query and `ReconcilePaymentCommand` skip a
 * payment with no reference — there is nothing to ask the provider about. Every assertion below
 * is scoped to this programme regardless.
 *
 * It calls the **job**, never the queue. A test that subscribed to the product's own queue would
 * race whatever worker is running, which is how `TP-92`'s dead-letter test passed alone and
 * failed half the time in a full run.
 */

const run = Date.now().toString(36);
const slug = `tp80-trip-${run}`;
const DAY_MS = 86_400_000;
const BASE_MINOR = 20_000;
const DEPOSIT_MINOR = 4_000;
const SEATS = 20;

let api: TestApi;
let gateway: FakeGateway;
let job: ReconcilePaymentsJob;
let stale: StalePaymentsQuery;
let reconcile: ReconcilePaymentCommand;
let programmeId: string;
let departureDate: string;

const leadPhone = `010${String(Date.now()).slice(-8)}`;
const email = (name: string): string => `tp80.${name}.${run}@example.invalid`;
const key = (): string => `tp80-${run}-${Math.random().toString(36).slice(2)}-0000`;

interface Created {
  ref: string;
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

/** Books one adult and starts its deposit, returning the reference the provider answers about. */
async function bookAndStartPaying(browser: Browser): Promise<{ ref: string; reference: string }> {
  const booked = await browser.call<Created>('/api/v1/website/bookings', {
    method: 'POST',
    headers: { 'content-type': 'application/json', 'idempotency-key': key() },
    body: JSON.stringify(await withQuote(browser, bookingBody())),
  });
  if (booked.status !== 201) throw new Error(`booking failed: ${JSON.stringify(booked.body)}`);

  const paid = await browser.call<{ reference: string }>(
    `/api/v1/website/bookings/${booked.body.ref}/payments`,
    {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ choice: 'deposit' }),
    },
  );
  if (paid.status !== 201) throw new Error(`payment failed: ${JSON.stringify(paid.body)}`);

  return { ref: booked.body.ref, reference: paid.body.reference };
}

/**
 * Puts a payment's start before the Cairo day began, which is the one thing a test cannot do by
 * waiting. Criterion 1 is about **yesterday's** payments, so a payment made in this run is
 * deliberately not one of them until it is moved.
 */
const madeYesterday = (reference: string): Promise<unknown> =>
  api.prisma.payment.updateMany({
    where: { idempotencyKey: reference },
    data: { createdAt: new Date(cairoDayStart(cairoDay()).getTime() - 3 * 3_600_000) },
  });

const bookingOf = (ref: string) =>
  api.prisma.booking.findUniqueOrThrow({
    where: { ref },
    select: { id: true, status: true, paymentStatus: true, paidMinor: true, heldUntil: true },
  });

const paymentOf = (reference: string) =>
  api.prisma.payment.findFirstOrThrow({
    where: { idempotencyKey: reference },
    select: { id: true, status: true, amountMinor: true, currency: true },
  });

/** The rows this run's reconciliation flagged for Finance. */
const flagged = async (paymentId: string) =>
  api.prisma.auditLog.findMany({
    where: { entity: 'payment', entityId: paymentId, action: 'payment.reconcile-mismatch' },
  });

beforeAll(async () => {
  api = await startApi();
  gateway = api.get(FakeGateway);
  job = api.get(ReconcilePaymentsJob);
  stale = api.get(StalePaymentsQuery);
  reconcile = api.get(ReconcilePaymentCommand);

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
      depositPct: 20,
      schedule: {
        create: { mode: 'dates', seatsPerDeparture: SEATS, cutoffHours: 12, minPax: 1, maxPax: 10 },
      },
      departures: { create: { startDate, seats: SEATS, seatsSold: 0 } },
    },
    select: { id: true },
  });

  programmeId = programme.id;
});

afterEach(async () => {
  // `audit_log` does not cascade from anything — `actorId` is deliberately not a foreign key and
  // `entityId` is a plain column, so the log survives whatever it was about (`TP-461`). It is
  // deleted by the payment ids this run created.
  const payments = await api.prisma.payment.findMany({
    where: { booking: { programmeId } },
    select: { id: true },
  });
  await api.prisma.auditLog.deleteMany({
    where: { entity: 'payment', entityId: { in: payments.map((payment) => payment.id) } },
  });

  // Confirming a payment writes an outbox message (`TP-53`) and issues an invoice (`TP-371`), so
  // this suite creates rows it would otherwise leave behind — and a `pending` outbox row is
  // claimed by `email-outbox.int-spec.ts`'s dispatcher, which claims everything due by design.
  // **A suite cleans up what it creates.**
  await api.prisma.outboxMessage.deleteMany({
    where: { toEmail: { endsWith: `${run}@example.invalid` } },
  });
  // Invoices first: one does not cascade from its booking, because a numbered document outlives
  // what it was for (`D56`).
  await api.prisma.invoice.deleteMany({ where: { booking: { programmeId } } });
  await api.prisma.paymentEvent.deleteMany({ where: { payment: { booking: { programmeId } } } });
  await api.prisma.payment.deleteMany({ where: { booking: { programmeId } } });
  await api.prisma.booking.deleteMany({ where: { programmeId } });
  await api.prisma.customer.deleteMany({ where: { email: { endsWith: `${run}@example.invalid` } } });
  await api.prisma.customer.deleteMany({ where: { phone: `+20${leadPhone.slice(1)}` } });
  await api.prisma.departure.updateMany({ where: { programmeId }, data: { seatsSold: 0 } });
  await api.prisma.idempotencyKey.deleteMany({ where: { idemKey: { contains: run } } });
  gateway.willSucceed();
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

  await api.prisma.outboxMessage.deleteMany({
    where: { toEmail: { endsWith: `${run}@example.invalid` } },
  });
  await api.prisma.customer.deleteMany({ where: { email: { endsWith: `${run}@example.invalid` } } });
  await api.close();
});

describe('TP-80 which payments the job asks about', () => {
  it("TP-80 leaves today's payments alone, because the day is not over", async () => {
    // Deliberately not back-dated: a payment started minutes ago is somebody still at the
    // checkout, and asking the provider about it would be asking before they have finished.
    const { ref } = await bookAndStartPaying(api.browser());

    const found = await stale.run(cairoDayStart(cairoDay()));

    expect(found.map((payment) => payment.ref)).not.toContain(ref);
  });

  it("TP-80 finds yesterday's unanswered payment", async () => {
    const { ref, reference } = await bookAndStartPaying(api.browser());
    await madeYesterday(reference);

    const found = await stale.run(cairoDayStart(cairoDay()));

    expect(found.map((payment) => payment.ref)).toContain(ref);
  });

  it('TP-80 asks about a booking once however many attempts it has', async () => {
    const browser = api.browser();
    const { ref, reference } = await bookAndStartPaying(browser);
    await madeYesterday(reference);

    // A second attempt on the same booking: `TP-45` makes each one its own row, so a card
    // declined and retried leaves two pending references on one booking.
    const booking = await bookingOf(ref);
    await api.prisma.payment.create({
      data: {
        bookingId: booking.id,
        customerId: (
          await api.prisma.booking.findUniqueOrThrow({
            where: { id: booking.id },
            select: { customerId: true },
          })
        ).customerId,
        kind: 'deposit',
        method: 'card',
        status: 'pending',
        amountMinor: DEPOSIT_MINOR,
        currency: 'USD',
        idempotencyKey: `${reference}-second`,
        createdAt: new Date(cairoDayStart(cairoDay()).getTime() - 2 * 3_600_000),
      },
    });

    const found = await stale.run(cairoDayStart(cairoDay()));

    expect(found.filter((payment) => payment.ref === ref)).toHaveLength(1);
  });
});

describe('TP-80 what the job does with each answer', () => {
  it('TP-80 confirms a booking the provider had taken payment for', async () => {
    const { ref, reference } = await bookAndStartPaying(api.browser());
    await madeYesterday(reference);
    // The missed webhook: the money went through and the callback never reached us.
    gateway.hasSettled(reference);

    await job.run();

    const after = await bookingOf(ref);
    expect(after.status).toBe('confirmed');
    expect(after.paymentStatus).toBe('deposit_paid');
    expect(after.paidMinor).toBe(DEPOSIT_MINOR);
    // The seats are bought, so nothing may release them (`TP-76`).
    expect(after.heldUntil).toBeNull();

    const payment = await paymentOf(reference);
    expect(payment.status).toBe('succeeded');

    // The one thing in the database that says why a booking is confirmed with no webhook behind
    // it. Honest rather than convenient: we asked, so there was never a signature to check.
    const events = await api.prisma.paymentEvent.findMany({ where: { paymentId: payment.id } });
    expect(events).toHaveLength(1);
    expect(events[0]?.signatureValid).toBe(false);
  });

  it('TP-80 changes nothing when the provider has no record of it', async () => {
    const { ref, reference } = await bookAndStartPaying(api.browser());
    await madeYesterday(reference);
    // Nothing scripted: the provider has never heard of this reference.

    const before = await bookingOf(ref);
    await job.run();
    const after = await bookingOf(ref);

    expect(after).toEqual(before);
    expect((await paymentOf(reference)).status).toBe('pending');
    expect(await api.prisma.paymentEvent.count({ where: { payment: { booking: { programmeId } } } })).toBe(0);

    // The answer, not only the rows: the provider **did** answer, and it said nobody paid. This
    // is asserted against the next test's `unknown`, because the two look identical from the
    // outside — nothing changed either way — and `UC-J01` acts on the difference.
    expect(await reconcile.run(before.id)).toBe('unpaid');
  });

  it('TP-80 leaves a booking exactly as it was when the provider does not answer', async () => {
    const { ref, reference } = await bookAndStartPaying(api.browser());
    await madeYesterday(reference);
    // The case a careless version gets wrong, and the reason `Reconciliation` has three members
    // instead of being a boolean: "the provider did not answer" is not "nobody paid".
    gateway.cannotBeAsked(reference);
    gateway.hasSettled(reference);

    const before = await bookingOf(ref);
    await job.run();
    const after = await bookingOf(ref);

    expect(after).toEqual(before);
    expect((await paymentOf(reference)).status).toBe('pending');
    // And nothing is flagged: an unreachable provider is not a difference.
    expect(await flagged((await paymentOf(reference)).id)).toHaveLength(0);
  });

  it('TP-80 says it could not find out, which is not the same as nobody paid', async () => {
    const { ref, reference } = await bookAndStartPaying(api.browser());
    await madeYesterday(reference);
    gateway.hasSettled(reference);
    gateway.cannotBeAsked(reference);

    const booking = await bookingOf(ref);

    // **The claim the test above cannot make.** Its rows are untouched either way, and so are
    // the "provider has no record" test's — from the outside the two are identical. `unknown` is
    // what stops `expire-holds` taking the seats off somebody who may have paid, which is the
    // single worst thing the booking flow can do, and a version reporting `unpaid` here would
    // pass every other assertion in this file.
    //
    // It asks the command rather than the job, and asks **once**: `cannotBeAsked` is a one-shot
    // script on purpose (`D28` — the fake times out, then a retry succeeds), so a second ask on
    // the same reference would be answered and would report `paid`. Found by writing it the
    // other way round.
    expect(await reconcile.run(booking.id)).toBe('unknown');
    expect(await bookingOf(ref)).toEqual(booking);
  });
});

describe('TP-80 a difference is flagged for Finance', () => {
  it('TP-80 records a provider that took a different amount, and credits what was taken', async () => {
    const { ref, reference } = await bookAndStartPaying(api.browser());
    await madeYesterday(reference);
    // $45 taken where $40 was asked for.
    gateway.hasSettled(reference, 'succeeded', { amountMinor: 4_500, currency: 'USD' });

    const paymentId = (await paymentOf(reference)).id;
    await job.run();

    const rows = await flagged(paymentId);
    expect(rows).toHaveLength(1);
    expect(rows[0]).toMatchObject({
      actorType: 'system',
      actorId: null,
      before: { amountMinor: DEPOSIT_MINOR, currency: 'USD' },
      after: { amountMinor: 4_500, currency: 'USD' },
    });

    // `paid_minor` means money **received**: the booking is credited with what was actually
    // taken, not with what we asked for.
    expect((await bookingOf(ref)).paidMinor).toBe(4_500);
  });

  it('TP-80 records a provider that took another currency, and credits nothing', async () => {
    const { ref, reference } = await bookAndStartPaying(api.browser());
    await madeYesterday(reference);
    gateway.hasSettled(reference, 'succeeded', { amountMinor: 200_000, currency: 'EGP' });

    const paymentId = (await paymentOf(reference)).id;
    await job.run();

    expect(await flagged(paymentId)).toHaveLength(1);

    const after = await bookingOf(ref);
    // The booking is confirmed — something did happen at the provider — and **nothing is
    // credited**, because converting would be this command inventing a rate (`D26`).
    expect(after.status).toBe('confirmed');
    expect(after.paidMinor).toBe(0);
  });

  it('TP-80 credits what the booking asked for when the provider reported no amount', async () => {
    const { ref, reference } = await bookAndStartPaying(api.browser());
    await madeYesterday(reference);
    // A success with no usable figure against it. Both adapters produce this when they cannot
    // read an amount, and it was found by running the job rather than by reading the code: a
    // succeeded payment cannot have taken nothing, so nought is a parse failure, not a refund.
    gateway.hasSettled(reference, 'succeeded', { amountMinor: 0, currency: 'USD' });

    const paymentId = (await paymentOf(reference)).id;
    await job.run();

    const after = await bookingOf(ref);
    expect(after.status).toBe('confirmed');
    // **Not nought.** Crediting the provider's unreadable figure would leave somebody who has
    // paid still owing the money, chased by `send-balance-reminders`.
    expect(after.paidMinor).toBe(DEPOSIT_MINOR);

    const rows = await flagged(paymentId);
    expect(rows).toHaveLength(1);
    expect(rows[0]).toMatchObject({ after: { amountMinor: 0, currency: 'USD' } });
  });

  it('TP-80 flags nothing when the figures agree, which is every ordinary payment', async () => {
    const { reference } = await bookAndStartPaying(api.browser());
    await madeYesterday(reference);
    gateway.hasSettled(reference);

    const paymentId = (await paymentOf(reference)).id;
    await job.run();

    expect(await flagged(paymentId)).toHaveLength(0);
  });

  it('TP-80 flags nothing for a payment the provider refused', async () => {
    const { ref, reference } = await bookAndStartPaying(api.browser());
    await madeYesterday(reference);
    // A declined card for a figure nobody paid. Flagging it would bury the real differences.
    gateway.hasSettled(reference, 'failed', { amountMinor: 999, currency: 'USD' });

    const paymentId = (await paymentOf(reference)).id;
    await job.run();

    expect(await flagged(paymentId)).toHaveLength(0);
    expect((await paymentOf(reference)).status).toBe('failed');
    expect((await bookingOf(ref)).paidMinor).toBe(0);
  });
});
