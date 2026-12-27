import { cairoDay, eventQueue } from '@tourpass/shared';
import { afterAll, afterEach, beforeAll, describe, expect, it } from 'vitest';

import { FakeGateway } from '../../src/modules/payments/index.js';
import { PgBossService } from '../../src/platform/jobs/index.js';
import { withQuote } from '../setup/quote.js';
import { startApi, type Browser, type TestApi } from '../setup/test-app.js';

/**
 * `UC-B13` — cancel a trip (`TP-52`, test `TP-323`).
 *
 * All four criteria against real rows: a real booking, a real deposit confirmed by a signed
 * callback, a real cancellation, and real refund rows with a real credit note. Only the provider
 * is faked (`D28`).
 *
 * **Two programmes, because the published policy has two halves** (`D59`). One has a 24-hour free
 * window and no tiers, which is every programme the prototype ships; the other has no free window
 * and two `{ days, pct }` tiers, which is the arrangement that makes the site's own
 * *"{d}+ days before: {p}% back"* line mean anything. A free window of a whole day puts every
 * tier out of reach, so one programme cannot exercise both.
 *
 * It builds everything it needs. **An integration test may not read a seeded row** (`TP-42`
 * learned that in CI, where the database is migrated and never seeded).
 */

const run = Date.now().toString(36);
const freeSlug = `tp52-free-${run}`;
const tieredSlug = `tp52-tiered-${run}`;
const DAY_MS = 86_400_000;
const BASE_MINOR = 30_000;
const DEPOSIT_PCT = 20;
/** Two adults at $300 each. */
const TOTAL_MINOR = 60_000;
const DEPOSIT_MINOR = 12_000;
const BALANCE_MINOR = 48_000;
const PASSWORD = 'a-long-enough-password';

let api: TestApi;
let gateway: FakeGateway;
let jobs: PgBossService;
let freeProgrammeId: string;
let tieredProgrammeId: string;
/** 40 days out, so a 30-day tier is met and a 14-day one is not the highest. */
let farDate: string;
/** Inside both the 24-hour free window and every tier: the trip leaves tomorrow. */
let soonDate: string;

const email = (who: string): string => `tp52.${who}.${run}@example.invalid`;
const phone = (digit: string): string => `010${String(Date.now()).slice(-7)}${digit}`;
const key = (): string => `tp52-${run}-${Math.random().toString(36).slice(2)}-0000`;
/**
 * The Cairo calendar day `days` from now — never `toISOString`.
 *
 * Between 22:00 UTC and midnight the UTC day is still yesterday in Cairo, so a UTC `+1 day`
 * lands on **today** and every rule here reads it as a trip that has already started
 * (`D12`). `TP-51` found exactly this in `apply-a-voucher.int-spec.ts`, which had been green
 * for twenty-two hours a day since it was written.
 */
const dayAfter = (days: number): string => cairoDay(new Date(Date.now() + days * DAY_MS));

interface Problem {
  status: number;
  code: string;
  title: string;
  requestId: string;
  details?: Record<string, unknown>;
}

/** What a refusal actually tells the caller, once the per-request parts are set aside. */
const told = (problem: Problem) => ({ status: problem.status, code: problem.code, title: problem.title });

interface Preview {
  ref: string;
  status: string;
  refundMinor: number;
  pctBack: number;
  reason: string;
  tier: { days: number; pct: number } | null;
  problem: string | null;
  freeCancellationHours: number;
  paidMinor: number;
  totalMinor: number;
}

interface Cancelled {
  ref: string;
  seatsReleased: number;
  refundMinor: number;
  refundReason: string;
  refundSentMinor: number;
  creditNoteNumber: string | null;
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
      firstName: 'Nadia',
      lastName: 'Farouk',
      whatsappConsent: false,
    }),
  });

  if (reply.status !== 201) throw new Error(`register failed: ${JSON.stringify(reply.body)}`);

  return { browser, phone: mobile };
}

/** Books a trip. `paid: false` leaves it `held`, which is a booking that has paid nothing. */
async function book(
  browser: Browser,
  who: string,
  leadPhone: string,
  slug: string,
  date: string,
  { paid = true }: { paid?: boolean } = {},
): Promise<string> {
  const booking = await browser.call<{ ref: string }>('/api/v1/website/bookings', {
    method: 'POST',
    headers: { 'content-type': 'application/json', 'idempotency-key': key() },
    body: JSON.stringify(
      await withQuote(browser, {
        programme: slug,
        date,
        adults: 2,
        children: 0,
        infants: 0,
        singleRooms: 0,
        addons: [],
        lead: { fullName: 'Nadia Farouk', email: email(who), phone: leadPhone },
        travellers: [
          { fullName: 'Nadia Farouk', ageGroup: 'adult' },
          { fullName: 'Omar Farouk', ageGroup: 'adult' },
        ],
      }),
    ),
  });

  if (booking.status !== 201) throw new Error(`booking failed: ${JSON.stringify(booking.body)}`);
  if (!paid) return booking.body.ref;

  const started = await browser.call<{ reference: string }>(
    `/api/v1/website/bookings/${booking.body.ref}/payments`,
    { method: 'POST', body: JSON.stringify({ choice: 'deposit' }) },
  );

  await browser.call('/api/v1/webhooks/paymob', {
    method: 'POST',
    body: gateway.callbackFor(started.body.reference, 'succeeded').rawBody,
  });

  return booking.body.ref;
}

const previewOf = (browser: Browser, ref: string) =>
  browser.call<Preview & Problem>(`/api/v1/client/trips/${ref}/cancellation-preview`);

const cancel = (browser: Browser, ref: string) =>
  browser.call<Cancelled & Problem>(`/api/v1/client/trips/${ref}/cancel`, { method: 'POST' });

const seatsSoldOn = async (programmeId: string, date: string): Promise<number> =>
  (
    await api.prisma.departure.findFirstOrThrow({
      where: { programmeId, startDate: new Date(`${date}T00:00:00.000Z`) },
      select: { seatsSold: true },
    })
  ).seatsSold;

let owner: { browser: Browser; phone: string };
let stranger: { browser: Browser; phone: string };

beforeAll(async () => {
  api = await startApi();
  gateway = api.get(FakeGateway);
  jobs = api.get(PgBossService);

  const type = await api.prisma.programmeType.upsert({
    where: { code: 'day' },
    update: {},
    create: { code: 'day', name: { en: 'Day trip', ar: 'رحلة يوم' } },
  });

  farDate = dayAfter(40);
  soonDate = dayAfter(1);

  const departures = {
    create: [
      { startDate: new Date(`${farDate}T00:00:00.000Z`), seats: 40, seatsSold: 0 },
      { startDate: new Date(`${soonDate}T00:00:00.000Z`), seats: 40, seatsSold: 0 },
    ],
  };

  const programme = (slug: string, policy: unknown) => ({
    slug,
    typeId: type.id,
    status: 'published' as const,
    title: { en: 'A trip that exists only for this test', ar: 'رحلة للاختبار' },
    days: 1,
    nights: 0,
    basePriceMinor: BASE_MINOR,
    currency: 'USD',
    depositPct: DEPOSIT_PCT,
    policy: policy as object,
    // `cutoffHours: 0`, so a departure tomorrow can still be booked: this suite needs a trip
    // *inside* the free window, and the ordinary 12-hour cut-off would refuse to sell it.
    schedule: {
      create: { mode: 'dates' as const, seatsPerDeparture: 40, cutoffHours: 0, minPax: 1, maxPax: 10 },
    },
    departures,
  });

  const free = await api.prisma.programme.create({
    data: programme(freeSlug, { freeH: 24, rules: [] }),
    select: { id: true },
  });
  const tiered = await api.prisma.programme.create({
    // No free window at all, so the tiers decide. 40 days out meets the 30-day step; the
    // 14-day step is met too, and the highest one that is met wins (`D59`).
    data: programme(tieredSlug, {
      freeH: 0,
      rules: [
        { days: 14, pct: 25 },
        { days: 30, pct: 50 },
      ],
    }),
    select: { id: true },
  });

  freeProgrammeId = free.id;
  tieredProgrammeId = tiered.id;
  owner = await accountOf('owner', '1');
  stranger = await accountOf('stranger', '2');
});

afterEach(async () => {
  // A suite cleans up what it creates. Confirming a payment writes an outbox row (`TP-53`) and an
  // invoice (`TP-371`), and a cancellation adds a credit note — and `invoices` deliberately does
  // **not** cascade from its booking (`D56`), so invoices go before bookings or the delete fails
  // on `invoices_booking_id_fkey`. A credit note points at its invoice, so it goes first of all.
  const programmes = { in: [freeProgrammeId, tieredProgrammeId] };

  // The queue first: a cancelled booking leaves an event behind, and the assertion above
  // reads that queue by booking id.
  for (const booking of await api.prisma.booking.findMany({
    where: { programmeId: programmes },
    select: { id: true },
  })) {
    for (const queued of await jobs
      .instance()
      .findJobs(eventQueue('BookingCancelled'), { data: { bookingId: booking.id } })) {
      await jobs.instance().deleteJob(eventQueue('BookingCancelled'), queued.id);
    }
  }

  await api.prisma.outboxMessage.deleteMany({
    where: { toEmail: { endsWith: `${run}@example.invalid` } },
  });
  await api.prisma.invoiceLine.deleteMany({ where: { invoice: { booking: { programmeId: programmes } } } });
  await api.prisma.invoice.deleteMany({
    where: { booking: { programmeId: programmes }, kind: 'credit_note' },
  });
  await api.prisma.invoice.deleteMany({ where: { booking: { programmeId: programmes } } });
  await api.prisma.paymentEvent.deleteMany({ where: { payment: { booking: { programmeId: programmes } } } });
  // Refunds name the payment they give back, so they go before it (`payments_refund_for_id_fkey`).
  await api.prisma.payment.deleteMany({ where: { booking: { programmeId: programmes }, kind: 'refund' } });
  await api.prisma.payment.deleteMany({ where: { booking: { programmeId: programmes } } });
  await api.prisma.bookingTraveller.deleteMany({ where: { booking: { programmeId: programmes } } });
  await api.prisma.booking.deleteMany({ where: { programmeId: programmes } });
  await api.prisma.departure.updateMany({ where: { programmeId: programmes }, data: { seatsSold: 0 } });
  await api.prisma.idempotencyKey.deleteMany({ where: { idemKey: { contains: run } } });
  await api.prisma.storedQuote.deleteMany({ where: { programmeId: programmes } });
  gateway.refundWillSucceed();
});

afterAll(async () => {
  const programmes = { in: [freeProgrammeId, tieredProgrammeId].filter(Boolean) };

  if (freeProgrammeId) {
    await api.prisma.departure.deleteMany({ where: { programmeId: programmes } });
    await api.prisma.programme.deleteMany({ where: { id: programmes } });
  }

  await api.prisma.customerSession.deleteMany({
    where: { customer: { email: { endsWith: `${run}@example.invalid` } } },
  });
  await api.prisma.customer.deleteMany({ where: { email: { endsWith: `${run}@example.invalid` } } });
  await api.close();
});

describe('TP-52 what cancelling would do', () => {
  it('TP-52 criterion 1: shows the refund from the policy saved at booking time', async () => {
    const ref = await book(owner.browser, 'owner', owner.phone, freeSlug, farDate);

    const preview = await previewOf(owner.browser, ref);

    expect(preview.status).toBe(200);
    expect(preview.body).toMatchObject({
      ref,
      status: 'confirmed',
      // 40 days out, inside a 24-hour window measured from departure: everything comes back.
      pctBack: 100,
      reason: 'free_window',
      // Capped at what was actually paid — the deposit, not the whole trip price.
      refundMinor: DEPOSIT_MINOR,
      paidMinor: DEPOSIT_MINOR,
      totalMinor: TOTAL_MINOR,
      tier: null,
      problem: null,
      freeCancellationHours: 24,
    });
  });

  it('TP-52 criterion 1: the tiers decide when there is no free window', async () => {
    const ref = await book(owner.browser, 'owner', owner.phone, tieredSlug, farDate);

    const preview = await previewOf(owner.browser, ref);

    // 40 days out meets both steps, and the highest threshold that is met wins.
    expect(preview.body).toMatchObject({
      pctBack: 50,
      reason: 'tier',
      tier: { days: 30, pct: 50 },
      freeCancellationHours: 0,
    });
    // 50% of the trip price is 30,000, which is more than has been paid, so it is capped.
    expect(preview.body.refundMinor).toBe(DEPOSIT_MINOR);
  });

  it('TP-52 criterion 3: a booking that has paid nothing is told why, not refused', async () => {
    const ref = await book(owner.browser, 'owner', owner.phone, freeSlug, farDate, { paid: false });

    const preview = await previewOf(owner.browser, ref);

    expect(preview.body).toMatchObject({
      status: 'held',
      refundMinor: 0,
      pctBack: 0,
      reason: 'nothing_paid',
      problem: null,
    });
  });

  it('TP-52 criterion 4: a trip inside the window has no tier left to reach', async () => {
    // Tomorrow, on the programme with no free window: both steps want days, and there is one.
    const ref = await book(owner.browser, 'owner', owner.phone, tieredSlug, soonDate);

    const preview = await previewOf(owner.browser, ref);

    expect(preview.body).toMatchObject({ refundMinor: 0, pctBack: 0, reason: 'window_closed' });
  });

  it('TP-52 reading the preview changes nothing at all', async () => {
    const ref = await book(owner.browser, 'owner', owner.phone, freeSlug, farDate);

    await previewOf(owner.browser, ref);
    await previewOf(owner.browser, ref);

    const booking = await api.prisma.booking.findFirstOrThrow({
      where: { ref },
      select: { status: true, cancelledAt: true, refundMinor: true, refundReason: true },
    });

    expect(booking).toEqual({
      status: 'confirmed',
      cancelledAt: null,
      refundMinor: null,
      refundReason: null,
    });
  });

  it('TP-52 another customer’s reference has nothing to preview', async () => {
    const ref = await book(owner.browser, 'owner', owner.phone, freeSlug, farDate);

    const theirs = await previewOf(stranger.browser, ref);
    const nobodys = await previewOf(stranger.browser, 'TP-NONE-9999');

    // Compared **against each other**, which is the only way to claim two refusals are
    // indistinguishable: a 403 here would say *that reference exists and is not yours* (`D55`).
    expect(told(theirs.body)).toEqual(told(nobodys.body));
    expect(theirs.status).toBe(404);
  });

  it('TP-52 a signed-out visitor is told nothing about a trip', async () => {
    const ref = await book(owner.browser, 'owner', owner.phone, freeSlug, farDate);

    const reply = await api
      .browser('vitest-anon')
      .call<Problem>(`/api/v1/client/trips/${ref}/cancellation-preview`);

    expect(reply.status).toBe(401);
  });
});

describe('TP-52 cancelling', () => {
  it('TP-52 criterion 2: cancels the booking, releases the seats and sends the refund', async () => {
    const ref = await book(owner.browser, 'owner', owner.phone, freeSlug, farDate);

    expect(await seatsSoldOn(freeProgrammeId, farDate)).toBe(2);

    const cancelled = await cancel(owner.browser, ref);

    expect(cancelled.status).toBe(200);
    expect(cancelled.body).toMatchObject({
      ref,
      seatsReleased: 2,
      refundMinor: DEPOSIT_MINOR,
      refundReason: 'free_window',
      refundSentMinor: DEPOSIT_MINOR,
    });
    expect(cancelled.body.creditNoteNumber).toMatch(/^TPC-\d{4}-\d{4,}$/);

    // The seats really went back to the departure, not just to the response.
    expect(await seatsSoldOn(freeProgrammeId, farDate)).toBe(0);

    const booking = await api.prisma.booking.findFirstOrThrow({
      where: { ref },
      select: { status: true, paymentStatus: true, paidMinor: true, heldUntil: true, cancelledAt: true },
    });

    expect(booking.status).toBe('cancelled');
    expect(booking.paymentStatus).toBe('refunded');
    // Credited back down: the money is no longer held against this booking.
    expect(booking.paidMinor).toBe(0);
    expect(booking.heldUntil).toBeNull();
    expect(booking.cancelledAt).not.toBeNull();
  });

  it('TP-52 criterion 2: the refund is its own payment, against the one it gives back', async () => {
    const ref = await book(owner.browser, 'owner', owner.phone, freeSlug, farDate);
    await cancel(owner.browser, ref);

    const payments = await api.prisma.payment.findMany({
      where: { booking: { ref } },
      orderBy: { createdAt: 'asc' },
      select: { kind: true, status: true, amountMinor: true, refundForId: true, id: true },
    });

    expect(payments).toHaveLength(2);
    const [deposit, refund] = payments;

    expect(deposit).toMatchObject({ kind: 'deposit', amountMinor: DEPOSIT_MINOR });
    // Marked `refunded`, which is what stops the same money going back twice (`payment.ts`).
    expect(deposit?.status).toBe('refunded');

    expect(refund).toMatchObject({
      kind: 'refund',
      status: 'succeeded',
      amountMinor: DEPOSIT_MINOR,
      refundForId: deposit?.id,
    });
  });

  it('TP-52 criterion 2: the provider was asked for exactly that transaction', async () => {
    const ref = await book(owner.browser, 'owner', owner.phone, freeSlug, farDate);

    const deposit = await api.prisma.payment.findFirstOrThrow({
      where: { booking: { ref }, kind: 'deposit' },
      select: { providerRef: true },
    });

    const before = gateway.refunds.length;
    await cancel(owner.browser, ref);

    const asked = gateway.refunds.slice(before);
    expect(asked).toHaveLength(1);
    // Paymob refunds a *transaction*, so the provider's own id is what it is given — never our
    // booking reference.
    expect(asked[0]?.providerRef).toBe(deposit.providerRef);
    expect(asked[0]?.amount).toEqual({ amountMinor: DEPOSIT_MINOR, currency: 'USD' });
  });

  it('TP-52 criterion 2: it tells the waitlist and the voucher that the seats are free', async () => {
    const ref = await book(owner.browser, 'owner', owner.phone, freeSlug, farDate);
    await cancel(owner.browser, ref);

    // `BookingCancelled` is published inside the cancelling transaction (`D2`), which is what
    // `UC-J03` and `TP-46` read. `reason` is `traveller` here, not `hold_expired`.
    const { id } = await api.prisma.booking.findFirstOrThrow({ where: { ref }, select: { id: true } });

    const queued = await jobs
      .instance()
      .findJobs(eventQueue('BookingCancelled'), { data: { bookingId: id } });

    expect(queued).toHaveLength(1);
    expect(queued[0]?.data).toMatchObject({ reference: ref, seats: 2, reason: 'traveller' });
  });

  it('TP-52 criterion 3: no refund due is saved with its reason, and issues no credit note', async () => {
    const ref = await book(owner.browser, 'owner', owner.phone, freeSlug, farDate, { paid: false });

    const cancelled = await cancel(owner.browser, ref);

    expect(cancelled.body).toMatchObject({
      refundMinor: 0,
      refundReason: 'nothing_paid',
      refundSentMinor: 0,
      // Nothing was sold, so there is no invoice to correct.
      creditNoteNumber: null,
    });

    const booking = await api.prisma.booking.findFirstOrThrow({
      where: { ref },
      select: { refundMinor: true, refundReason: true },
    });

    // **Saved, not left null.** `0` with a reason beside it says the policy gave nothing back;
    // null would say nobody had cancelled (criterion 3).
    expect(booking).toEqual({ refundMinor: 0, refundReason: 'nothing_paid' });
  });

  it('TP-52 criterion 3: too late for any tier is saved as window_closed', async () => {
    const ref = await book(owner.browser, 'owner', owner.phone, tieredSlug, soonDate);

    const cancelled = await cancel(owner.browser, ref);

    expect(cancelled.body).toMatchObject({ refundMinor: 0, refundReason: 'window_closed' });
    expect(cancelled.body.creditNoteNumber).toBeNull();

    // The seats still come back. A refund and a seat are different questions: the company keeps
    // the money, and the date is free for somebody else.
    expect(await seatsSoldOn(tieredProgrammeId, soonDate)).toBe(0);
  });

  it('TP-52 criterion 4: a trip that has started is not cancelled here', async () => {
    const ref = await book(owner.browser, 'owner', owner.phone, freeSlug, farDate);

    // Moved to today, which is what a trip leaving this morning looks like: still `confirmed`,
    // because nothing marks a trip complete yet.
    const today = new Date().toISOString().slice(0, 10);
    await api.prisma.booking.updateMany({
      where: { ref },
      data: { startDate: new Date(`${today}T00:00:00.000Z`) },
    });

    const preview = await previewOf(owner.browser, ref);
    expect(preview.body).toMatchObject({ problem: 'trip_started', refundMinor: 0 });

    const refused = await cancel(owner.browser, ref);
    expect(refused.status).toBe(409);
    expect(refused.body.code).toBe('BOOKING_STATE_INVALID');
    expect(refused.body.details?.problem).toBe('trip_started');

    expect(
      (await api.prisma.booking.findFirstOrThrow({ where: { ref }, select: { status: true } })).status,
    ).toBe('confirmed');
  });

  it('TP-52 cancelling twice refuses the second and releases the seats once', async () => {
    const ref = await book(owner.browser, 'owner', owner.phone, freeSlug, farDate);

    await cancel(owner.browser, ref);
    const again = await cancel(owner.browser, ref);

    expect(again.status).toBe(409);
    expect(again.body.details?.problem).toBe('already_cancelled');
    // Not 4, which is what a second release would leave: `seatsSold` cannot go below zero, so a
    // double release shows up as a departure that oversells for ever afterwards.
    expect(await seatsSoldOn(freeProgrammeId, farDate)).toBe(0);

    expect(await api.prisma.invoice.count({ where: { booking: { ref }, kind: 'credit_note' } })).toBe(1);
  });

  it('TP-52 another customer cannot cancel a trip that is not theirs', async () => {
    const ref = await book(owner.browser, 'owner', owner.phone, freeSlug, farDate);

    const theirs = await cancel(stranger.browser, ref);
    const nobodys = await cancel(stranger.browser, 'TP-NONE-9999');

    expect(told(theirs.body)).toEqual(told(nobodys.body));
    expect(theirs.status).toBe(404);

    // And it really is still live, not merely refused.
    expect(
      (await api.prisma.booking.findFirstOrThrow({ where: { ref }, select: { status: true } })).status,
    ).toBe('confirmed');
  });

  it('TP-52 a provider that refuses the refund still leaves the trip cancelled', async () => {
    const ref = await book(owner.browser, 'owner', owner.phone, freeSlug, farDate);
    gateway.refundWillFail();

    const cancelled = await cancel(owner.browser, ref);

    expect(cancelled.status).toBe(200);
    // The policy still owes it, and the credit note still says so — `refundSentMinor` is what
    // actually moved, and it is the difference staff have to make up.
    expect(cancelled.body).toMatchObject({ refundMinor: DEPOSIT_MINOR, refundSentMinor: 0 });
    expect(cancelled.body.creditNoteNumber).toMatch(/^TPC-/);

    const booking = await api.prisma.booking.findFirstOrThrow({
      where: { ref },
      select: { status: true, paidMinor: true, paymentStatus: true },
    });

    // Cancelled and the seats back, but the money has **not** been credited down: it never left.
    expect(booking.status).toBe('cancelled');
    expect(booking.paidMinor).toBe(DEPOSIT_MINOR);
    expect(booking.paymentStatus).toBe('deposit_paid');
    expect(await seatsSoldOn(freeProgrammeId, farDate)).toBe(0);

    const refund = await api.prisma.payment.findFirstOrThrow({
      where: { booking: { ref }, kind: 'refund' },
      select: { status: true },
    });

    expect(refund.status).toBe('failed');
  });

  it('TP-52 a provider that does not answer leaves the refund waiting, not lost', async () => {
    const ref = await book(owner.browser, 'owner', owner.phone, freeSlug, farDate);
    gateway.refundWillTimeOut();

    const cancelled = await cancel(owner.browser, ref);

    expect(cancelled.status).toBe(200);
    expect(cancelled.body.refundSentMinor).toBe(0);

    // The row exists and is still `pending`, which is the pair staff look for: a credit note
    // with no succeeded refund beside it.
    const refund = await api.prisma.payment.findFirstOrThrow({
      where: { booking: { ref }, kind: 'refund' },
      select: { status: true, amountMinor: true },
    });

    expect(refund).toMatchObject({ status: 'pending', amountMinor: DEPOSIT_MINOR });
  });

  it('TP-52 a trip paid in two goes is refunded newest payment first', async () => {
    const ref = await book(owner.browser, 'owner', owner.phone, freeSlug, farDate);

    // Pay the balance too, so there are two succeeded transactions to divide a refund across.
    const balance = await owner.browser.call<{ reference: string }>(`/api/v1/client/trips/${ref}/payments`, {
      method: 'POST',
    });
    const started = await api.prisma.payment.findFirstOrThrow({
      where: { booking: { ref }, kind: 'balance' },
      select: { idempotencyKey: true },
    });
    expect(balance.status).toBe(201);
    await owner.browser.call('/api/v1/webhooks/paymob', {
      method: 'POST',
      body: gateway.callbackFor(started.idempotencyKey ?? '', 'succeeded').rawBody,
    });

    const before = gateway.refunds.length;
    const cancelled = await cancel(owner.browser, ref);

    // The whole trip comes back inside the free window, so both transactions are reached.
    expect(cancelled.body.refundMinor).toBe(TOTAL_MINOR);
    expect(cancelled.body.refundSentMinor).toBe(TOTAL_MINOR);

    const asked = gateway.refunds.slice(before);
    expect(asked).toHaveLength(2);
    // Newest first (`D59`): the balance, taken moments ago, before the deposit.
    expect(asked.map((one) => one.amount.amountMinor)).toEqual([BALANCE_MINOR, DEPOSIT_MINOR]);

    // **One credit note for the cancellation**, not one per transaction (`D57`, `D59`).
    expect(await api.prisma.invoice.count({ where: { booking: { ref }, kind: 'credit_note' } })).toBe(1);

    expect(
      (await api.prisma.booking.findFirstOrThrow({ where: { ref }, select: { paidMinor: true } })).paidMinor,
    ).toBe(0);
  });
});
