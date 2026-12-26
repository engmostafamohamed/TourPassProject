import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import { CREDIT_NOTE_SERIES, IssueCreditNoteCommand } from '../../src/modules/invoicing/index.js';
import { FakeGateway } from '../../src/modules/payments/index.js';
import { withQuote } from '../setup/quote.js';
import { startApi, type Browser, type TestApi } from '../setup/test-app.js';

/**
 * `UC-B12` — download an invoice (`TP-51`, test `TP-275`).
 *
 * Three criteria, and the first two are only answerable against real rows: an invoice exists
 * because a webhook confirmed a payment, and the PDF is bytes a route produced. The third —
 * *"given a refund, a credit note appears next to the original invoice"* — is tested by issuing
 * one directly, because **nothing in this product refunds yet**: that is `UC-S15`, a staff
 * action in an admin dashboard that is not built, and `PaymentGateway` has no refund either
 * (`TP-100` left it out rather than inventing an endpoint). The command is built and tested; the
 * caller is the refund story's.
 *
 * It builds its own programme, departure and add-on. **An integration test may not read a seeded
 * row** (`TP-42` learned that in CI, where the database is migrated and never seeded).
 */

const run = Date.now().toString(36);
const slug = `tp51-invoice-${run}`;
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

const email = (who: string): string => `tp51.${who}.${run}@example.invalid`;
const phone = (digit: string): string => `010${String(Date.now()).slice(-7)}${digit}`;
const key = (): string => `tp51-${run}-${Math.random().toString(36).slice(2)}-0000`;
const addonCode = `tp51-guide-${run}`;

interface Created {
  ref: string;
}

interface Problem {
  status: number;
  code: string;
  title: string;
  requestId: string;
  details?: Record<string, unknown>;
}

/** What a refusal actually tells the caller, once the per-request parts are set aside. */
const told = (problem: Problem) => ({
  status: problem.status,
  code: problem.code,
  title: problem.title,
});

interface CreditNote {
  number: string;
  issuedOn: string;
  totalMinor: number;
}

interface InvoiceSummary {
  number: string;
  issuedOn: string;
  currency: string;
  totalMinor: number;
  bookingRef: string;
  programmeTitle: { en: string; ar: string };
  creditNotes: CreditNote[];
}

interface InvoiceDocument extends Omit<InvoiceSummary, 'creditNotes'> {
  kind: string;
  creditForNumber: string | null;
  subtotalMinor: number;
  vatMinor: number;
  lines: { description: { en: string; ar: string }; qty: number; unitMinor: number; totalMinor: number }[];
  startDate: string;
  endDate: string;
  customerName: string;
  customerEmail: string;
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
      firstName: 'Salma',
      lastName: 'Adel',
      whatsappConsent: false,
    }),
  });

  if (reply.status !== 201) throw new Error(`register failed: ${JSON.stringify(reply.body)}`);

  return { browser, phone: mobile };
}

/** Books a trip and confirms its deposit with a signed webhook, which is what issues the invoice. */
async function bookAndConfirm(browser: Browser, who: string, leadPhone: string): Promise<string> {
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
        singleRooms: 0,
        addons: [{ code: addonCode, qty: 1 }],
        lead: { fullName: 'Salma Adel', email: email(who), phone: leadPhone },
        travellers: [
          { fullName: 'Salma Adel', ageGroup: 'adult' },
          { fullName: 'Tarek Adel', ageGroup: 'adult' },
        ],
      }),
    ),
  });

  if (booking.status !== 201) throw new Error(`booking failed: ${JSON.stringify(booking.body)}`);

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

/** Issues a credit note the way the refund story will, once there is one. */
async function creditNote(invoiceNumber: string, refundMinor: number): Promise<{ number: string }> {
  const command = api.get(IssueCreditNoteCommand);
  const invoice = await api.prisma.invoice.findUniqueOrThrow({
    where: { number: invoiceNumber },
    select: { id: true },
  });

  return api.prisma.$transaction((tx) => command.run(tx, invoice.id, refundMinor));
}

let ownerBrowser: Browser;
let strangerBrowser: Browser;
let bookingRef: string;
let invoiceNumber: string;

beforeAll(async () => {
  api = await startApi();
  gateway = api.get(FakeGateway);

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
      // Deliberately **not** zero: one assertion below is that this figure never reaches the
      // customer, and a zero would pass whether it leaked or not (`D55` ruling 4).
      costMinor: 1_700,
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
      title: { en: 'Two days that exist only for this test', ar: 'يومان للاختبار' },
      days: 2,
      nights: 1,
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

  const owner = await accountOf('owner', '1');
  ownerBrowser = owner.browser;
  bookingRef = await bookAndConfirm(ownerBrowser, 'owner', owner.phone);

  const stranger = await accountOf('stranger', '2');
  strangerBrowser = stranger.browser;

  const [first] = (await ownerBrowser.call<InvoiceSummary[]>('/api/v1/client/invoices')).body;
  if (!first) throw new Error('the booking was confirmed and no invoice was issued');
  invoiceNumber = first.number;
});

afterAll(async () => {
  if (programmeId) {
    // `invoices` does not cascade from the booking — a numbered document outlives what it was
    // for — so it goes first, or `booking.deleteMany` fails on its foreign key. The credit
    // notes point at their invoices, so they have to be cleared before the invoices they credit.
    await api.prisma.invoice.deleteMany({ where: { booking: { programmeId }, kind: 'credit_note' } });
    await api.prisma.invoice.deleteMany({ where: { booking: { programmeId } } });
    await api.prisma.paymentEvent.deleteMany({ where: { payment: { booking: { programmeId } } } });
    await api.prisma.payment.deleteMany({ where: { booking: { programmeId } } });
    await api.prisma.booking.deleteMany({ where: { programmeId } });
    await api.prisma.departure.deleteMany({ where: { programmeId } });
    await api.prisma.programmeAddon.deleteMany({ where: { programmeId } });
    await api.prisma.programme.delete({ where: { id: programmeId } });
  }
  if (addonId) await api.prisma.addon.delete({ where: { id: addonId } });

  // Every suite clears up what it creates: confirming a payment writes an outbox row, and the
  // dispatcher claims everything due.
  await api.prisma.outboxMessage.deleteMany({ where: { toEmail: { endsWith: `${run}@example.invalid` } } });
  await api.prisma.customerSession.deleteMany({
    where: { customer: { email: { endsWith: `${run}@example.invalid` } } },
  });
  await api.prisma.customer.deleteMany({ where: { email: { endsWith: `${run}@example.invalid` } } });
  await api.prisma.idempotencyKey.deleteMany({ where: { idemKey: { contains: run } } });
  await api.close();
});

describe('TP-51 downloading an invoice', () => {
  it('TP-51 criterion 1: a succeeded payment leaves an invoice with a yearly sequence number', () => {
    // `TP-371` issues it inside the confirming transaction; this is the criterion as the story
    // words it, checked from the customer's own side rather than from the issuing command's.
    expect(invoiceNumber).toMatch(/^TPI-\d{4}-\d{4,}$/);
    expect(invoiceNumber.slice(4, 8)).toBe(String(new Date().getFullYear()));
  });

  it('TP-51 lists the invoice with its booking and its total', async () => {
    const reply = await ownerBrowser.call<InvoiceSummary[]>('/api/v1/client/invoices');

    expect(reply.status).toBe(200);
    expect(reply.body).toHaveLength(1);
    expect(reply.body[0]).toMatchObject({
      number: invoiceNumber,
      bookingRef,
      currency: 'USD',
      // Two adults at $300 plus a $50 guide for the group.
      totalMinor: BASE_MINOR * 2 + ADDON_MINOR,
      creditNotes: [],
    });
  });

  it('TP-51 criterion 2: opens the document with every line on it', async () => {
    const reply = await ownerBrowser.call<InvoiceDocument>(`/api/v1/client/invoices/${invoiceNumber}`);

    expect(reply.status).toBe(200);
    expect(reply.body.kind).toBe('invoice');
    expect(reply.body.creditForNumber).toBeNull();
    expect(reply.body.customerEmail).toBe(email('owner'));
    expect(reply.body.vatMinor).toBe(0);

    // The one property an invoice must have, asserted against the document rather than the
    // function that built it: the lines add up to the total.
    const sum = reply.body.lines.reduce((total, line) => total + line.totalMinor, 0);
    expect(sum).toBe(reply.body.totalMinor);
    expect(reply.body.lines).toHaveLength(2);
  });

  it('TP-51 never publishes what an extra costs TourPass', async () => {
    const reply = await ownerBrowser.call(`/api/v1/client/invoices/${invoiceNumber}`);

    // The add-on carries a real `costMinor` of 1,700, so this means the field is absent rather
    // than coincidentally zero. The public quote published it for a fortnight (`#45` review).
    expect(JSON.stringify(reply.body)).not.toContain('1700');
    expect(JSON.stringify(reply.body).toLowerCase()).not.toContain('cost');
  });

  it.each(['en', 'ar'] as const)('TP-51 criterion 2: downloads it as a PDF in %s', async (lang) => {
    const reply = await ownerBrowser.call<string>(
      `/api/v1/client/invoices/${invoiceNumber}/pdf?lang=${lang}`,
    );

    expect(reply.status).toBe(200);
    expect(reply.headers.get('content-type')).toContain('application/pdf');
    expect(reply.headers.get('content-disposition')).toContain(`${invoiceNumber}.pdf`);
    expect(reply.body.startsWith('%PDF-')).toBe(true);
  });

  it('TP-51 refuses a PDF with a problem document, not with a broken file', async () => {
    // **The contract said a 404 here was a PDF**, because `@ApiProduces('application/pdf')`
    // applies to the operation and not to its success — caught by `openapi.contract.spec.ts`,
    // which asks every failure for a `ProblemDetails`. A generated client would have tried to
    // hand somebody a Blob instead of "we have no such invoice".
    //
    // **What was sent was right all along**, and that is worth knowing rather than guessing:
    // `ProblemDetailsFilter` calls `res.type('application/problem+json')`, which overrides
    // anything the route set. So this asserts the type the filter chooses, and the fault was in
    // the published document and nowhere else.
    const reply = await strangerBrowser.call<Problem>(`/api/v1/client/invoices/${invoiceNumber}/pdf?lang=en`);

    expect(reply.status).toBe(404);
    expect(reply.headers.get('content-type')).toContain('application/problem+json');
    expect(told(reply.body)).toEqual({ status: 404, code: 'NOT_FOUND', title: 'No such invoice.' });
  });

  it('TP-51 refuses a language it does not write', async () => {
    const reply = await ownerBrowser.call<{ code: string; details: { fields: { path: string }[] } }>(
      `/api/v1/client/invoices/${invoiceNumber}/pdf?lang=fr`,
    );

    expect(reply.status).toBe(422);
    expect(reply.body.code).toBe('VALIDATION_FAILED');
    expect(reply.body.details.fields[0]?.path).toBe('lang');
  });

  it('TP-51 answers somebody else’s invoice exactly as it answers one that does not exist', async () => {
    // `D55` ruling 2, inherited. Asserted **against each other**, which is the only way to claim
    // two refusals are indistinguishable — and it matters more here than on a trip, because an
    // invoice number is a sequence: confirming one exists hands back a count of every sale.
    const theirs = await strangerBrowser.call<Problem>(`/api/v1/client/invoices/${invoiceNumber}`);
    const nobodys = await strangerBrowser.call<Problem>('/api/v1/client/invoices/TPI-2026-9999');

    expect(theirs.status).toBe(404);
    // Everything but the two things that differ for an honest reason: `requestId` is new on
    // every response by design, and `details.number` echoes what the caller themselves asked.
    expect(told(theirs.body)).toEqual(told(nobodys.body));
    expect(told(theirs.body)).toEqual({ status: 404, code: 'NOT_FOUND', title: 'No such invoice.' });
  });

  it('TP-51 answers the stranger exactly as it answers the owner’s own bad number', async () => {
    // The other half of the same claim: a number that exists and is not yours must also be
    // indistinguishable from a number that exists for nobody *to the person who owns one*.
    const mine = await ownerBrowser.call<Problem>('/api/v1/client/invoices/TPI-2026-9998');
    const theirs = await strangerBrowser.call<Problem>(`/api/v1/client/invoices/${invoiceNumber}`);

    expect(told(mine.body)).toEqual(told(theirs.body));
  });

  it('TP-51 refuses a visitor with no session, so the page can send them to sign in', async () => {
    const reply = await api.browser().call<{ code: string }>('/api/v1/client/invoices');

    expect(reply.status).toBe(401);
    expect(reply.body.code).toBe('UNAUTHENTICATED');
  });

  it('TP-51 criterion 3: a credit note appears under the invoice it credits', async () => {
    const note = await creditNote(invoiceNumber, 10_000);

    expect(note.number.startsWith(`${CREDIT_NOTE_SERIES}-`)).toBe(true);

    const reply = await ownerBrowser.call<InvoiceSummary[]>('/api/v1/client/invoices');

    // Nested under its invoice and not a second entry in the list: a credit note means nothing
    // on its own, and a list with both at the top level is only "next to" until somebody sorts.
    expect(reply.body).toHaveLength(1);
    expect(reply.body[0]?.creditNotes).toHaveLength(1);
    expect(reply.body[0]?.creditNotes[0]).toMatchObject({ number: note.number, totalMinor: -10_000 });
  });

  it('TP-51 draws the credit note too, and says which invoice it credits', async () => {
    const list = (await ownerBrowser.call<InvoiceSummary[]>('/api/v1/client/invoices')).body;
    const number = list[0]?.creditNotes[0]?.number ?? '';

    const document = await ownerBrowser.call<InvoiceDocument>(`/api/v1/client/invoices/${number}`);
    expect(document.body.kind).toBe('credit_note');
    expect(document.body.creditForNumber).toBe(invoiceNumber);
    expect(document.body.totalMinor).toBeLessThan(0);

    const pdf = await ownerBrowser.call<string>(`/api/v1/client/invoices/${number}/pdf?lang=ar`);
    expect(pdf.status).toBe(200);
    expect(pdf.body.startsWith('%PDF-')).toBe(true);
  });

  it('TP-51 numbers credit notes in their own series, not the invoices’', async () => {
    // `D56` left this to this story and the answer is a second series. Two notes, so this also
    // proves the counter advances rather than reusing a number — which is the one mistake the
    // prototype's `Math.max(...used) + 1` makes.
    const second = await creditNote(invoiceNumber, 5_000);

    expect(second.number).toMatch(/^TPC-\d{4}-\d{4,}$/);
    expect(second.number).not.toBe(invoiceNumber);

    const notes = (await ownerBrowser.call<InvoiceSummary[]>('/api/v1/client/invoices')).body[0]?.creditNotes;
    expect(notes).toHaveLength(2);
    expect(new Set(notes?.map((note) => note.number)).size).toBe(2);
  });

  it('TP-51 refuses a credit note for more than the invoice has left', async () => {
    // $350 invoiced, $150 already credited by the two above. Asking for the rest plus a cent has
    // to fail, or the account shows TourPass owing money it never took.
    const remainder = BASE_MINOR * 2 + ADDON_MINOR - 15_000;

    await expect(creditNote(invoiceNumber, remainder + 1)).rejects.toThrow();
    // And the refusal is a refusal, not a document: nothing was written and no number was spent.
    const notes = (await ownerBrowser.call<InvoiceSummary[]>('/api/v1/client/invoices')).body[0]?.creditNotes;
    expect(notes).toHaveLength(2);
  });
});
