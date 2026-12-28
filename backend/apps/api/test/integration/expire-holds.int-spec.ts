import { eventQueue } from '@tourpass/shared';
import { afterAll, afterEach, beforeAll, describe, expect, it } from 'vitest';

import { ExpireHoldsJob } from '../../src/modules/payments/jobs/expire-holds.job.js';
import { FakeGateway } from '../../src/modules/payments/index.js';
import { ConfigService } from '../../src/platform/config/config.service.js';
import { PgBossService } from '../../src/platform/jobs/index.js';
import { withQuote } from '../setup/quote.js';
import { startApi, type Browser, type TestApi } from '../setup/test-app.js';

/**
 * `UC-J01` — expire unpaid holds (`TP-76`, test `TP-299`).
 *
 * `TP-41`'s fourth acceptance criterion, which `TP-41` could only do half of: it sets
 * `heldUntil` and nothing emptied it, so every seat a visitor ever held was held for ever.
 *
 * Every claim here is one a unit test cannot make. That a released seat is really back on the
 * departure row is a claim about two tables; that the job **asks the provider first** is a claim
 * about an order of operations across two modules; and that a webhook arriving after an inquiry
 * has already settled the payment changes nothing is a claim about a unique index, which is the
 * only thing that actually enforces it.
 *
 * It builds its own programme, its own departure and its own bookings and deletes them again. An
 * integration test may not read a seeded row — `TP-42` landed on `main` red for exactly that,
 * because CI migrates an empty database and never seeds it.
 *
 * **One thing it cannot keep to itself**: the job reads every lapsed hold in the database, not
 * only this file's, so running it against a seeded development database also expires whatever
 * the seed is holding. In CI that is nothing, because the database is empty and migrated; locally
 * it is the one booking the prototype marks `held`, whose hold lapsed in October 2026. The
 * assertions below are all scoped to this programme, so nothing here depends on it either way,
 * and `pnpm db:seed` puts the row back.
 */

const run = Date.now().toString(36);
const slug = `tp76-trip-${run}`;
const DAY_MS = 86_400_000;
const BASE_MINOR = 20_000;
const SEATS = 20;

let api: TestApi;
let gateway: FakeGateway;
let job: ExpireHoldsJob;
let jobs: PgBossService;
let programmeId: string;
let departureId: string;
let departureDate: string;

const leadPhone = `010${String(Date.now()).slice(-8)}`;
const email = (name: string): string => `tp76.${name}.${run}@example.invalid`;
const key = (): string => `tp76-${run}-${Math.random().toString(36).slice(2)}-0000`;

interface Created {
  ref: string;
  status: string;
  totalMinor: number;
  depositMinor: number;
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

/** Books one adult on the departure, through the real endpoint. */
async function book(browser: Browser): Promise<Created> {
  const reply = await browser.call<Created>('/api/v1/website/bookings', {
    method: 'POST',
    headers: { 'content-type': 'application/json', 'idempotency-key': key() },
    body: JSON.stringify(await withQuote(browser, bookingBody())),
  });

  if (reply.status !== 201) throw new Error(`booking failed: ${JSON.stringify(reply.body)}`);

  return reply.body;
}

/** Starts a payment and returns the reference the provider will answer about. */
async function pay(browser: Browser, ref: string): Promise<string> {
  const reply = await browser.call<{ reference: string }>(`/api/v1/website/bookings/${ref}/payments`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ choice: 'deposit' }),
  });

  if (reply.status !== 201) throw new Error(`payment failed: ${JSON.stringify(reply.body)}`);

  return reply.body.reference;
}

/** Puts a booking's hold in the past, which is the one thing a test cannot do by waiting. */
const lapse = (ref: string, minutesAgo = 5): Promise<unknown> =>
  api.prisma.booking.updateMany({
    where: { ref },
    data: { heldUntil: new Date(Date.now() - minutesAgo * 60_000) },
  });

const bookingOf = (ref: string) =>
  api.prisma.booking.findUniqueOrThrow({
    where: { ref },
    select: { id: true, status: true, paymentStatus: true, paidMinor: true, heldUntil: true },
  });

const seatsSold = async (): Promise<number> =>
  (await api.prisma.departure.findUniqueOrThrow({ where: { id: departureId }, select: { seatsSold: true } }))
    .seatsSold;

beforeAll(async () => {
  api = await startApi();
  gateway = api.get(FakeGateway);
  job = api.get(ExpireHoldsJob);
  jobs = api.get(PgBossService);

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
    select: { id: true, departures: { select: { id: true } } },
  });

  programmeId = programme.id;
  departureId = programme.departures[0]?.id ?? '';
});

afterEach(async () => {
  // The queue first: a cancelled booking leaves an event behind, and the next test's assertions
  // read that queue by booking id.
  for (const booking of await api.prisma.booking.findMany({ where: { programmeId }, select: { id: true } })) {
    for (const queued of await jobs
      .instance()
      .findJobs(eventQueue('BookingCancelled'), { data: { bookingId: booking.id } })) {
      await jobs.instance().deleteJob(eventQueue('BookingCancelled'), queued.id);
    }
  }

  // Confirming a payment now writes a message into the outbox (`TP-53`), so this suite creates
  // rows it did not used to. Left behind they are a `pending` message that `email-outbox`'s
  // dispatcher claims — it claims everything due, by design — which made that suite's counts
  // depend on which files had run first. **A suite cleans up what it creates.**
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

describe('TP-76 a hold that nobody paid', () => {
  it('TP-76 gives the seats back and cancels the booking', async () => {
    const booking = await book(api.browser());
    expect(await seatsSold()).toBe(1);

    await lapse(booking.ref);
    await job.run();

    const after = await bookingOf(booking.ref);
    expect(after.status).toBe('cancelled');
    expect(await seatsSold()).toBe(0);
  });

  it('TP-76 clears the hold, so the next run cannot release the same seats twice', async () => {
    // Two bookings, one of them expired, so the count can show a seat being given back twice.
    // With one booking it could not: `release` clamps at zero, so a double release of the only
    // seat looks exactly like a single one.
    const lapsed = await book(api.browser());
    await book(api.browser());
    expect(await seatsSold()).toBe(2);

    await lapse(lapsed.ref);
    await job.run();
    await job.run();

    expect((await bookingOf(lapsed.ref)).heldUntil).toBeNull();
    expect(await seatsSold()).toBe(1);
  });

  it('TP-76 publishes BookingCancelled with the seats that came free', async () => {
    const booking = await book(api.browser());
    const { id } = await bookingOf(booking.ref);

    await lapse(booking.ref);
    await job.run();

    const queued = await jobs
      .instance()
      .findJobs(eventQueue('BookingCancelled'), { data: { bookingId: id } });

    expect(queued).toHaveLength(1);
    expect(queued[0]?.data).toMatchObject({
      bookingId: id,
      reference: booking.ref,
      departureId,
      seats: 1,
      reason: 'hold_expired',
    });
  });

  it('TP-76 leaves a hold that has not run out alone', async () => {
    const booking = await book(api.browser());

    await job.run();

    expect((await bookingOf(booking.ref)).status).toBe('held');
    expect(await seatsSold()).toBe(1);
  });

  it('TP-76 cancels a booking that reached the checkout and stopped there', async () => {
    // `pending_payment` keeps the hold it was given: starting a payment does not extend it, so a
    // job that only looked at `held` would leave these seats blocked for ever.
    const browser = api.browser();
    const booking = await book(browser);
    await pay(browser, booking.ref);

    await lapse(booking.ref);
    await job.run();

    expect((await bookingOf(booking.ref)).status).toBe('cancelled');
    expect(await seatsSold()).toBe(0);
  });
});

describe('TP-459 the traveller is told', () => {
  /** Every `hold_expired` message this run has written, newest last. */
  const toldAbout = (ref: string) =>
    api.prisma.outboxMessage
      .findMany({
        where: { template: 'hold_expired', toEmail: { endsWith: `${run}@example.invalid` } },
        select: {
          toEmail: true,
          locale: true,
          payload: true,
          status: true,
          subjectKind: true,
          subjectId: true,
        },
        orderBy: { createdAt: 'asc' },
      })
      .then((rows) => rows.filter((row) => (row.payload as { reference?: string }).reference === ref));

  it('TP-459 writes one message, to the person who booked, saying what they can book again', async () => {
    const booking = await book(api.browser());
    const { id } = await bookingOf(booking.ref);

    await lapse(booking.ref);
    await job.run();

    const messages = await toldAbout(booking.ref);
    expect(messages).toHaveLength(1);

    const message = messages[0];
    expect(message?.toEmail).toBe(email('sarah'));
    expect(message?.status).toBe('pending');
    // Beside the booking it is about, so the admin can show it there (`TP-11`).
    expect(message?.subjectKind).toBe('booking');
    expect(message?.subjectId).toBe(id);

    expect(message?.payload).toMatchObject({
      reference: booking.ref,
      firstName: 'Sarah',
      programme: { en: 'A trip that exists only for this test', ar: 'رحلة للاختبار' },
      startDate: departureDate,
    });

    // The **programme**, not the booking: the booking is cancelled, and a link to a dead
    // reference is worse than no link. The whole address is asserted, origin included, because
    // it comes from configuration and a hard-coded host is a dead link for ever.
    expect((message?.payload as { bookUrl: string }).bookUrl).toBe(
      `${api.get(ConfigService).publicWebsiteUrl}/book/${slug}`,
    );
  });

  /**
   * The claim the whole shape of this was chosen for. `TP-459` was written as a
   * `BookingCancelled` handler, and pg-boss delivers at least once — so a handler would
   * eventually tell somebody twice that their seats are gone, with nothing in `outbox_messages`
   * able to stop it. Written inside `ExpireHoldCommand`'s transaction instead, the second run
   * finds a booking that is already cancelled and writes nothing (`D53`).
   */
  it('TP-459 tells them once, however often the job runs', async () => {
    const booking = await book(api.browser());

    await lapse(booking.ref);
    await job.run();
    await job.run();
    await job.run();

    expect(await toldAbout(booking.ref)).toHaveLength(1);
  });

  it('TP-459 writes it in the language the booking was made in', async () => {
    const booking = await book(api.browser());
    await api.prisma.customer.updateMany({ where: { email: email('sarah') }, data: { locale: 'ar' } });

    await lapse(booking.ref);
    await job.run();

    expect((await toldAbout(booking.ref))[0]?.locale).toBe('ar');
  });

  it('TP-459 says nothing about a hold that has not run out', async () => {
    const booking = await book(api.browser());

    await job.run();

    expect(await toldAbout(booking.ref)).toHaveLength(0);
  });

  /**
   * The booking the provider had taken payment for is **confirmed**, not expired, so it gets the
   * confirmation and never this. Telling somebody who has just paid that their seats were
   * released is the one message this job must never send, and the order `ExpireHoldsJob` runs in
   * — ask the provider first — is the only thing that prevents it.
   */
  it('TP-459 says nothing to somebody the provider says has paid', async () => {
    const browser = api.browser();
    const booking = await book(browser);
    const reference = await pay(browser, booking.ref);
    gateway.hasSettled(reference);

    await lapse(booking.ref);
    await job.run();

    expect(await toldAbout(booking.ref)).toHaveLength(0);

    const confirmations = await api.prisma.outboxMessage.count({
      where: { template: 'booking_confirmed', toEmail: email('sarah') },
    });
    expect(confirmations).toBe(1);
  });
});

describe('TP-76 the provider is asked first', () => {
  it('TP-76 confirms a booking the provider had taken payment for', async () => {
    // The missed webhook. Paymob took the money, their callback never arrived, and our rows
    // still say pending — the one booking whose seats must never be given away.
    const browser = api.browser();
    const booking = await book(browser);
    const reference = await pay(browser, booking.ref);
    gateway.hasSettled(reference);

    await lapse(booking.ref);
    await job.run();

    const after = await bookingOf(booking.ref);
    expect(after.status).toBe('confirmed');
    expect(after.paymentStatus).toBe('deposit_paid');
    expect(after.paidMinor).toBe(booking.depositMinor);
    expect(after.heldUntil).toBeNull();
    // The seats are bought, so they stay sold.
    expect(await seatsSold()).toBe(1);
  });

  it('TP-76 records that confirmation as an event nobody signed', async () => {
    const browser = api.browser();
    const booking = await book(browser);
    const reference = await pay(browser, booking.ref);
    gateway.hasSettled(reference);

    await lapse(booking.ref);
    await job.run();

    const events = await api.prisma.paymentEvent.findMany({
      where: { payment: { booking: { ref: booking.ref } } },
      select: { signatureValid: true, processedAt: true, payload: true },
    });

    expect(events).toHaveLength(1);
    // False, and honestly so: we opened the connection and asked, so there was no signature to
    // check. It is also the only thing in the database that says why this booking is confirmed
    // when no webhook ever arrived.
    expect(events[0]?.signatureValid).toBe(false);
    expect(events[0]?.processedAt).not.toBeNull();
    expect(events[0]?.payload).toMatchObject({ source: 'fake-inquiry', outcome: 'succeeded' });
  });

  it('TP-76 ignores the webhook that turns up after the inquiry settled it', async () => {
    const browser = api.browser();
    const booking = await book(browser);
    const reference = await pay(browser, booking.ref);
    gateway.hasSettled(reference);

    await lapse(booking.ref);
    await job.run();

    const late = await browser.call('/api/v1/webhooks/paymob', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: gateway.callbackFor(reference).rawBody,
    });

    // 200, because from the provider's side it *was* handled — by the inquiry. Anything else and
    // Paymob retries for ever.
    expect(late.status).toBe(200);

    const after = await bookingOf(booking.ref);
    // The deposit once, not twice. The unique index on `provider_event_id` is what enforces it,
    // and it only works because both paths spell the id the same way.
    expect(after.paidMinor).toBe(booking.depositMinor);
    expect(
      await api.prisma.paymentEvent.count({ where: { payment: { booking: { ref: booking.ref } } } }),
    ).toBe(1);
  });

  it('TP-76 leaves the booking alone when the provider cannot be asked', async () => {
    // "Nobody paid" and "I could not find out" are different answers. Only the first may cancel.
    const browser = api.browser();
    const booking = await book(browser);
    const reference = await pay(browser, booking.ref);
    gateway.cannotBeAsked(reference);

    await lapse(booking.ref);
    await job.run();

    expect((await bookingOf(booking.ref)).status).toBe('pending_payment');
    expect(await seatsSold()).toBe(1);
  });

  it('TP-76 expires it on the next run, once the provider can be asked again', async () => {
    const browser = api.browser();
    const booking = await book(browser);
    const reference = await pay(browser, booking.ref);
    gateway.cannotBeAsked(reference);

    await lapse(booking.ref);
    await job.run();
    await job.run();

    expect((await bookingOf(booking.ref)).status).toBe('cancelled');
    expect(await seatsSold()).toBe(0);
  });

  it('TP-76 records a refusal the provider reports, and still cancels', async () => {
    const browser = api.browser();
    const booking = await book(browser);
    const reference = await pay(browser, booking.ref);
    gateway.hasSettled(reference, 'failed');

    await lapse(booking.ref);
    await job.run();

    const payment = await api.prisma.payment.findFirstOrThrow({
      where: { idempotencyKey: reference },
      select: { status: true },
    });

    expect(payment.status).toBe('failed');
    expect((await bookingOf(booking.ref)).status).toBe('cancelled');
    expect(await seatsSold()).toBe(0);
  });
});
