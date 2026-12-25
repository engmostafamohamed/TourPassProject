import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import { FakeGateway } from '../../src/modules/payments/index.js';
import { withQuote } from '../setup/quote.js';
import { startApi, type Browser, type TestApi } from '../setup/test-app.js';

/**
 * `UC-B10` — open my trip from the confirmation email (`TP-49`, test `TP-273`).
 *
 * Three criteria, and all three are about **who is asking**, which is why they are tested here
 * and not in a unit spec. There is nothing to fake: the refusal is a `findFirst` with two
 * conditions, so the only way to know it refuses is to sign in as somebody else and ask.
 *
 * The flow it builds is the real one, end to end — an account, a booking against it, a deposit
 * confirmed by a signed webhook, and then the trip page's own request with that account's cookie.
 * The reference it asks for is **taken out of the confirmation email** rather than typed in,
 * because criterion 1 is about that link and nothing else had ever followed one.
 *
 * It builds its own programme, departure and add-on. **An integration test may not read a seeded
 * row** (`TP-42` learned that in CI, where the database is migrated and never seeded).
 */

const run = Date.now().toString(36);
const slug = `tp49-trip-${run}`;
const DAY_MS = 86_400_000;
const BASE_MINOR = 30_000;
const DEPOSIT_PCT = 20;
const ADDON_MINOR = 5_000;
const PASSWORD = 'a-long-enough-password';

let api: TestApi;
let gateway: FakeGateway;
let programmeId: string;
let addonId: string;
let departureDate: string;

const email = (who: string): string => `tp49.${who}.${run}@example.invalid`;
const phone = (digit: string): string => `010${String(Date.now()).slice(-7)}${digit}`;
const key = (): string => `tp49-${run}-${Math.random().toString(36).slice(2)}-0000`;
const addonCode = `tp49-guide-${run}`;

interface Created {
  ref: string;
}

/** An account, signed in, in its own browser — the way a real customer reaches their trip. */
async function accountOf(who: string, digit: string): Promise<{ browser: Browser; phone: string }> {
  const browser = api.browser(`vitest-${who}`);
  const mobile = phone(digit);
  const reply = await browser.call('/api/v1/client/auth/register', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({
      email: email(who),
      password: PASSWORD,
      phone: mobile,
      firstName: 'Nour',
      lastName: 'Hassan',
      whatsappConsent: false,
    }),
  });

  if (reply.status !== 201) throw new Error(`register failed: ${JSON.stringify(reply.body)}`);

  return { browser, phone: mobile };
}

/**
 * Books a trip for that account and confirms it with a signed webhook.
 *
 * The booking goes through the **website**, anonymously, which is how one is really made — the
 * account is matched by the lead traveller's email (`TP-44`). So this also proves the two halves
 * meet: a trip booked with no session is reachable from the session that owns the address.
 */
async function bookAndConfirm(
  browser: Browser,
  who: string,
  leadPhone: string,
  extras: { code: string; qty: number }[] = [],
): Promise<string> {
  const booking = await browser.call<Created>('/api/v1/website/bookings', {
    method: 'POST',
    headers: { 'content-type': 'application/json', 'idempotency-key': key() },
    body: JSON.stringify(
      await withQuote(browser, {
        programme: slug,
        date: departureDate,
        adults: 2,
        children: 0,
        infants: 0,
        singleRooms: 1,
        addons: extras,
        lead: { fullName: 'Nour Hassan', email: email(who), phone: leadPhone },
        travellers: [
          { fullName: 'Nour Hassan', ageGroup: 'adult' },
          { fullName: 'Karim Hassan', ageGroup: 'adult' },
        ],
      }),
    ),
  });

  if (booking.status !== 201) throw new Error(`booking failed: ${JSON.stringify(booking.body)}`);

  const started = await browser.call<{ reference: string }>(
    `/api/v1/website/bookings/${booking.body.ref}/payments`,
    {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ choice: 'deposit' }),
    },
  );

  await browser.call('/api/v1/webhooks/paymob', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: gateway.callbackFor(started.body.reference, 'succeeded').rawBody,
  });

  return booking.body.ref;
}

interface Trip {
  ref: string;
  status: string;
  paymentStatus: string;
  programmeSlug: string;
  programmeTitle: { en: string; ar: string };
  startDate: string;
  endDate: string;
  adults: number;
  children: number;
  infants: number;
  singleRooms: number;
  travellers: { fullName: string; ageGroup: string }[];
  addons: { code: string; name: { en: string }; qty: number; totalMinor: number; onDate: string | null }[];
  currency: string;
  totalMinor: number;
  paidMinor: number;
  outstandingMinor: number;
  balanceDueOn: string | null;
}

const trip = (browser: Browser, ref: string) => browser.call<Trip>(`/api/v1/client/trips/${ref}`);

beforeAll(async () => {
  api = await startApi();
  gateway = api.get(FakeGateway);

  const type = await api.prisma.programmeType.upsert({
    where: { code: 'package' },
    update: {},
    create: { code: 'package', name: { en: 'Package', ar: 'باقة' } },
  });

  const day = new Date(Date.now() + 40 * DAY_MS);
  const startDate = new Date(Date.UTC(day.getUTCFullYear(), day.getUTCMonth(), day.getUTCDate()));
  departureDate = startDate.toISOString().slice(0, 10);

  const addon = await api.prisma.addon.create({
    data: {
      code: addonCode,
      kind: 'guide',
      unit: 'per_group',
      priceMinor: ADDON_MINOR,
      // Deliberately **not** zero: the whole point of one assertion below is that this figure
      // never reaches the customer, and a zero would pass whether it leaked or not.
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
      schedule: { create: { mode: 'dates', seatsPerDeparture: 20, cutoffHours: 12, minPax: 1, maxPax: 10 } },
      departures: { create: { startDate, seats: 20, seatsSold: 0 } },
      addons: { create: { addonId: addon.id, selectedByDefault: false, locked: false } },
    },
    select: { id: true },
  });

  programmeId = programme.id;
});

afterAll(async () => {
  if (programmeId) {
    // Confirming a payment now issues an invoice (`TP-371`), so this suite creates rows it did not
    // used to. `invoices` does not cascade from the booking — a numbered document outlives what it
    // was for — so it goes first, or `booking.deleteMany` fails on its foreign key.
    await api.prisma.invoice.deleteMany({ where: { booking: { programmeId } } });
    await api.prisma.paymentEvent.deleteMany({ where: { payment: { booking: { programmeId } } } });
    await api.prisma.payment.deleteMany({ where: { booking: { programmeId } } });
    await api.prisma.booking.deleteMany({ where: { programmeId } });
    await api.prisma.departure.deleteMany({ where: { programmeId } });
    await api.prisma.programmeAddon.deleteMany({ where: { programmeId } });
    await api.prisma.programme.delete({ where: { id: programmeId } });
  }
  if (addonId) await api.prisma.addon.delete({ where: { id: addonId } });

  // Every suite clears up what it creates: `confirmations-and-reminders` was failing because
  // three other files left outbox rows behind, and the dispatcher claims everything due.
  await api.prisma.outboxMessage.deleteMany({ where: { toEmail: { endsWith: `${run}@example.invalid` } } });
  await api.prisma.customerSession.deleteMany({
    where: { customer: { email: { endsWith: `${run}@example.invalid` } } },
  });
  await api.prisma.customer.deleteMany({ where: { email: { endsWith: `${run}@example.invalid` } } });
  await api.prisma.idempotencyKey.deleteMany({ where: { idemKey: { contains: run } } });
  await api.close();
});

describe('TP-49 opening my trip', () => {
  it('TP-49 refuses a visitor with no session, so the page can send them to sign in', async () => {
    const reply = await api.browser().call<{ code: string }>('/api/v1/client/trips/TP-EG11-3201');

    expect(reply.status).toBe(401);
    expect(reply.body.code).toBe('UNAUTHENTICATED');
  });

  it('TP-49 shows the dates, the travellers, the extras, what is paid and what is owed', async () => {
    const { browser, phone: mobile } = await accountOf('owner', '1');
    const ref = await bookAndConfirm(browser, 'owner', mobile, [{ code: addonCode, qty: 1 }]);

    const reply = await trip(browser, ref);

    expect(reply.status).toBe(200);
    const body = reply.body;

    // Criterion 2, field by field. The money is three figures from the server, not two and a
    // subtraction a page did for itself.
    expect(body.ref).toBe(ref);
    expect(body.status).toBe('confirmed');
    expect(body.paymentStatus).toBe('deposit_paid');
    expect(body.programmeSlug).toBe(slug);
    expect(body.programmeTitle.en).toBe('Three days that exist only for this test');
    expect(body.programmeTitle.ar).toBe('ثلاثة أيام للاختبار');
    expect(body.startDate).toBe(departureDate);
    expect(body.endDate).toBe(
      new Date(Date.parse(`${departureDate}T00:00:00Z`) + 2 * DAY_MS).toISOString().slice(0, 10),
    );
    expect(body.adults).toBe(2);
    expect(body.singleRooms).toBe(1);
    expect(body.travellers).toEqual([
      { fullName: 'Nour Hassan', ageGroup: 'adult' },
      { fullName: 'Karim Hassan', ageGroup: 'adult' },
    ]);
    expect(body.addons).toHaveLength(1);
    expect(body.addons[0]).toMatchObject({ code: addonCode, qty: 1, totalMinor: ADDON_MINOR });
    expect(body.currency).toBe('USD');

    // Two adults at $300 each plus a $50 guide, a fifth of it paid.
    const total = BASE_MINOR * 2 + ADDON_MINOR;
    expect(body.totalMinor).toBe(total);
    expect(body.paidMinor).toBe(Math.round((total * DEPOSIT_PCT) / 100));
    expect(body.outstandingMinor).toBe(total - body.paidMinor);
    expect(body.balanceDueOn).not.toBeNull();
  });

  it('TP-49 never tells the customer what an extra costs TourPass', async () => {
    // `booking_addons.cost_minor` is 1,200 on this line. The public quote published exactly this
    // field for a fortnight before the `#45` review caught it — every margin in the catalogue,
    // readable by anybody — and a customer is no more entitled to it than a stranger.
    const { browser, phone: mobile } = await accountOf('margins', '2');
    const ref = await bookAndConfirm(browser, 'margins', mobile, [{ code: addonCode, qty: 1 }]);

    const reply = await trip(browser, ref);

    expect(reply.status).toBe(200);
    expect(JSON.stringify(reply.body)).not.toContain('cost');
    expect(reply.body.addons[0]).not.toHaveProperty('costMinor');
  });

  it("TP-49 answers 404 for another customer's reference, exactly as for one that does not exist", async () => {
    const mine = await accountOf('mine', '3');
    const theirs = await accountOf('theirs', '4');
    const ref = await bookAndConfirm(mine.browser, 'mine', mine.phone);

    const stranger = await trip(theirs.browser, ref);
    const nobodys = await trip(theirs.browser, 'TP-ZZZZ-9999');

    // Criterion 3. **Not 403**: that would say *this reference exists and is not yours*, which
    // hands back the guessing game `TP-41`'s random reference exists to close. The two refusals
    // have to be indistinguishable, so they are asserted against each other.
    expect(stranger.status).toBe(404);
    expect(nobodys.status).toBe(404);
    expect(stranger.body).toMatchObject({ code: 'NOT_FOUND' });
    expect((stranger.body as unknown as { detail: string }).detail).toBe(
      (nobodys.body as unknown as { detail: string }).detail,
    );

    // And the owner still reaches it, so the refusal is about who asked and not about the row.
    expect((await trip(mine.browser, ref)).status).toBe(200);
  });

  it('TP-49 refuses a reference that is not shaped like one, naming the field', async () => {
    const { browser } = await accountOf('typo', '5');

    const reply = await browser.call<{ code: string; details: { fields: { path: string }[] } }>(
      '/api/v1/client/trips/not-a-reference',
    );

    expect(reply.status).toBe(422);
    expect(reply.body.code).toBe('VALIDATION_FAILED');
    expect(reply.body.details.fields[0]?.path).toBe('ref');
  });

  it('TP-49 opens the trip from the link in the confirmation email itself', async () => {
    const { browser, phone: mobile } = await accountOf('emailed', '6');
    const ref = await bookAndConfirm(browser, 'emailed', mobile);

    const message = await api.prisma.outboxMessage.findFirst({
      where: { toEmail: email('emailed'), template: 'booking_confirmed' },
    });
    const tripUrl = (message?.payload as { tripUrl?: string } | null)?.tripUrl ?? '';

    // The button `TP-53` has been mailing since the day it landed. Its path is the client
    // dashboard's, built by `tripLink` from `PUBLIC_APP_URL`; what this asserts is that the
    // reference in it is the one this endpoint answers for. Until today it led nowhere.
    expect(tripUrl).toContain(`/trips/${ref}`);
    const fromTheEmail = new URL(tripUrl).pathname.split('/').pop() ?? '';

    expect((await trip(browser, fromTheEmail)).status).toBe(200);
  });
});
