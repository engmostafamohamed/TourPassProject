import { afterAll, afterEach, beforeAll, describe, expect, it } from 'vitest';

import { ENQUIRIES_PER_WINDOW, ENQUIRY_WINDOW_MINUTES } from '../../src/modules/messaging/index.js';
import { CONTACT_EMAIL_KEY, ENQUIRY_TO_KEY } from '../../src/modules/settings/domain/setting-keys.js';
import { startApi, type TestApi } from '../setup/test-app.js';

/**
 * `UC-W08` (`TP-40`): a visitor writes to the team from the contact page.
 *
 * **All three criteria need a real database**, which is why this suite exists at all. "The team
 * receives it" is a claim about an outbox row written in the same transaction as the enquiry;
 * "nothing is sent" is a claim about rows *not* being there; and "many submissions from one
 * address are blocked" is a count that has to survive a restart and be shared by every instance,
 * so it is a table and not a number in this process (`D19`).
 *
 * Everything it needs it builds. `pnpm db:seed` writes the contact settings and CI migrates an
 * empty database and never seeds it, so a suite that read the seeded address would be green only
 * on a machine where somebody had run the seed.
 */

const run = Date.now().toString(36);
const TEAM = `team-${run}@tourpass.test`;

/** Addresses this suite owns, so its cleanup can never touch anybody else's rows. */
const mine = (what: string): string => `tp40-${what}-${run}@example.com`;

let api: TestApi;
let hadEnquiryTo = false;
// A `Json` column, so Prisma reads it as `JsonValue` — but `contact.email` is an address and
// `oneLine` reads it as a string, so this is the one shape there is to put back. Typing it
// `unknown` compiled and then failed `tsconfig.tools.json`, which is the whole of `pnpm typecheck`
// and not the one `tsc` run a direct `vitest` makes.
let hadContactEmail: string | null = null;

beforeAll(async () => {
  api = await startApi();

  const before = await api.prisma.setting.findMany({
    where: { settingKey: { in: [CONTACT_EMAIL_KEY, ENQUIRY_TO_KEY] } },
    select: { settingKey: true, value: true },
  });
  hadEnquiryTo = before.some((row) => row.settingKey === ENQUIRY_TO_KEY);
  const contactEmailBefore = before.find((row) => row.settingKey === CONTACT_EMAIL_KEY)?.value;
  hadContactEmail = typeof contactEmailBefore === 'string' ? contactEmailBefore : null;

  // The form delivers to a settings row, so this suite sets one of its own and puts back
  // whatever it found. Without it the endpoint correctly refuses with `UPSTREAM_FAILED`, which
  // is the state of a migrated-but-unseeded database and is asserted on purpose at the end.
  await api.prisma.setting.upsert({
    where: { settingKey: ENQUIRY_TO_KEY },
    create: { settingKey: ENQUIRY_TO_KEY, value: TEAM },
    update: { value: TEAM },
  });
});

afterEach(async () => {
  // A suite cleans up what it creates. Both tables, because an enquiry writes an outbox row in
  // the same transaction and `email-outbox.int-spec.ts` claims everything due by design — a row
  // left here turns that suite's counts into a function of which files ran first (`TP-53`).
  await api.prisma.enquiry.deleteMany({ where: { email: { contains: `tp40-` } } });
  await api.prisma.outboxMessage.deleteMany({ where: { toEmail: TEAM } });
});

afterAll(async () => {
  if (hadEnquiryTo) {
    await api.prisma.setting.update({ where: { settingKey: ENQUIRY_TO_KEY }, data: { value: TEAM } });
  } else {
    await api.prisma.setting.deleteMany({ where: { settingKey: ENQUIRY_TO_KEY } });
  }
  if (hadContactEmail !== null) {
    await api.prisma.setting.upsert({
      where: { settingKey: CONTACT_EMAIL_KEY },
      create: { settingKey: CONTACT_EMAIL_KEY, value: hadContactEmail },
      update: { value: hadContactEmail },
    });
  }

  await api.close();
});

/** A message as the form sends one. */
const message = (email: string, extra: Record<string, unknown> = {}): Record<string, unknown> => ({
  name: 'Sarah Whitfield',
  email,
  message: 'Which dates are left on the Luxor and Aswan trip in March, for two adults?',
  ...extra,
});

describe('TP-40 sending the team a message', () => {
  it('stores what was asked and writes the team a copy, in one go', async () => {
    const email = mine('kept');
    const reply = await api.browser().call<{ enquiryId: string }>('/api/v1/website/contact', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(message(email, { locale: 'ar' })),
    });

    expect(reply.status).toBe(201);

    const stored = await api.prisma.enquiry.findUnique({
      where: { id: reply.body.enquiryId },
      select: { name: true, email: true, message: true, locale: true, programmeId: true },
    });

    expect(stored).toEqual({
      name: 'Sarah Whitfield',
      email,
      message: 'Which dates are left on the Luxor and Aswan trip in March, for two adults?',
      locale: 'ar',
      programmeId: null,
    });

    // Criterion 1's "the team receives it". The row is the receipt: `dispatch-outbox` sends it a
    // minute later, so a slow email provider cannot make the form look broken to the visitor.
    const sent = await api.prisma.outboxMessage.findMany({
      where: { subjectKind: 'enquiry', subjectId: reply.body.enquiryId },
      select: { template: true, toEmail: true, payload: true },
    });

    expect(sent).toHaveLength(1);
    expect(sent[0]?.template).toBe('enquiry_received');
    // The team's own address out of the settings row, and **never** the one in the request: a
    // recipient a caller could choose would make a public form a way to send our mail to anybody.
    expect(sent[0]?.toEmail).toBe(TEAM);
    expect(sent[0]?.payload).toMatchObject({ email, locale: 'ar' });
  });

  it('stores one spelling of an address, so the limit below cannot be walked around', async () => {
    const email = mine('spelling');
    const reply = await api.browser().call<{ enquiryId: string }>('/api/v1/website/contact', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(message(email.toUpperCase())),
    });

    expect(reply.status).toBe(201);
    const stored = await api.prisma.enquiry.findUnique({
      where: { id: reply.body.enquiryId },
      select: { email: true },
    });
    expect(stored?.email).toBe(email);
  });

  it('names the trip when the visitor said which, and refuses one nobody can see', async () => {
    const programme = await api.prisma.programme.findFirst({
      where: { status: 'published' },
      select: { id: true, slug: true },
    });

    if (programme !== null) {
      const named = await api.browser().call<{ enquiryId: string }>('/api/v1/website/contact', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify(message(mine('named'), { programme: programme.slug })),
      });

      expect(named.status).toBe(201);
      const stored = await api.prisma.enquiry.findUnique({
        where: { id: named.body.enquiryId },
        select: { programmeId: true },
      });
      expect(stored?.programmeId).toBe(programme.id);
    }

    // A slug no visitor can see is refused rather than quietly dropped: the select is filled from
    // the published list, so an unknown one is a stale page or a hand-made request, and the
    // visitor is told which field to clear with their words still in the form.
    const unknown = await api
      .browser()
      .call<{ code: string; details: { fields: { path: string; reason: string }[] } }>(
        '/api/v1/website/contact',
        {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify(message(mine('unknown-trip'), { programme: 'no-such-trip' })),
        },
      );

    expect(unknown.status).toBe(422);
    expect(unknown.body.code).toBe('VALIDATION_FAILED');
    expect(unknown.body.details.fields).toEqual([
      { path: 'programme', reason: 'unknown_programme', message: expect.any(String) },
    ]);
    expect(await api.prisma.enquiry.count({ where: { email: mine('unknown-trip') } })).toBe(0);
  });
});

describe('TP-40 a message that cannot be accepted', () => {
  /**
   * Criterion 2, and the half that matters is the second clause: **nothing is sent**.
   *
   * A refusal that still wrote a row, or still wrote the team a copy, would be a form that
   * reports an error and mails the team anyway — and no unit test can say that, because the
   * claim is about rows that are not there.
   */
  it.each([
    ['a missing address', { email: undefined }, 'email'],
    ['an address that is not one', { email: 'sarah at example dot com' }, 'email'],
    ['no name at all', { name: '   ' }, 'name'],
    ['a message too short to answer', { message: 'hi' }, 'message'],
  ])('refuses %s and writes nothing', async (_what, broken, field) => {
    const body = { ...message(mine('refused')), ...broken };

    const reply = await api
      .browser()
      .call<{ code: string; details: { fields: { path: string }[] } }>('/api/v1/website/contact', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify(body),
      });

    expect(reply.status).toBe(422);
    expect(reply.body.code).toBe('VALIDATION_FAILED');
    // `D51`'s one shape, and the path names the control the form has to put the message beside.
    expect(reply.body.details.fields.map((problem) => problem.path)).toContain(field);

    expect(await api.prisma.enquiry.count({ where: { email: { contains: 'tp40-refused' } } })).toBe(0);
    expect(await api.prisma.outboxMessage.count({ where: { toEmail: TEAM } })).toBe(0);
  });
});

describe('TP-40 too many from one address', () => {
  it(`allows ${String(ENQUIRIES_PER_WINDOW)} and refuses the next, counting rows and not requests`, async () => {
    const email = mine('many');

    for (let n = 1; n <= ENQUIRIES_PER_WINDOW; n += 1) {
      const allowed = await api.browser().call('/api/v1/website/contact', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify(message(email)),
      });
      expect(allowed.status).toBe(201);
    }

    // A **fresh browser** for the one that is refused, to prove the count is per address and not
    // per connection: nothing about this request shares state with the three above.
    const refused = await api
      .browser()
      .call<{ code: string; details: { retryAfterSeconds: number } }>('/api/v1/website/contact', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify(message(email)),
      });

    expect(refused.status).toBe(429);
    expect(refused.body.code).toBe('RATE_LIMITED');
    expect(refused.body.details.retryAfterSeconds).toBeGreaterThan(0);
    expect(refused.body.details.retryAfterSeconds).toBeLessThanOrEqual(ENQUIRY_WINDOW_MINUTES * 60);
    // `ProblemDetailsFilter` turns `details.retryAfterSeconds` into the header, so every future
    // limit gets it without anybody remembering to add it (`TP-93`).
    expect(refused.headers.get('retry-after')).toBe(String(refused.body.details.retryAfterSeconds));

    expect(await api.prisma.enquiry.count({ where: { email } })).toBe(ENQUIRIES_PER_WINDOW);
  });

  it('says how long is left from the oldest message in the window, not the newest', async () => {
    const email = mine('oldest');

    for (let n = 1; n <= ENQUIRIES_PER_WINDOW; n += 1) {
      await api.browser().call('/api/v1/website/contact', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify(message(email)),
      });
    }

    // Spread across the window, which is the state of somebody who wrote through the morning —
    // and the only state that can tell the two readings apart. Sent in the same second, as the
    // test above sends them, the oldest and the newest are the same instant and a version that
    // reads the wrong one passes.
    const rows = await api.prisma.enquiry.findMany({ where: { email }, select: { id: true } });
    const minutesAgo = [14, 8, 1];
    await Promise.all(
      rows.map(async (row, n) =>
        api.prisma.enquiry.update({
          where: { id: row.id },
          data: { createdAt: new Date(Date.now() - (minutesAgo[n] ?? 1) * 60_000) },
        }),
      ),
    );

    const refused = await api
      .browser()
      .call<{ details: { retryAfterSeconds: number } }>('/api/v1/website/contact', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify(message(email)),
      });

    expect(refused.status).toBe(429);
    // The oldest falls out of the window in about a minute and the room it leaves is what lets
    // the next message through. Reading the newest instead would tell somebody to wait a quarter
    // of an hour when they have sixty seconds left.
    expect(refused.body.details.retryAfterSeconds).toBeGreaterThan(0);
    expect(refused.body.details.retryAfterSeconds).toBeLessThanOrEqual(90);
  });

  it('counts only inside the window, so an old message does not block a new one', async () => {
    const email = mine('window');

    for (let n = 1; n <= ENQUIRIES_PER_WINDOW; n += 1) {
      await api.browser().call('/api/v1/website/contact', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify(message(email)),
      });
    }

    // Back-dated past the window, which is the only way to test a sliding window without
    // waiting a quarter of an hour. `createdAt` is what the count reads, so this is the real
    // state of somebody who wrote three messages this morning.
    await api.prisma.enquiry.updateMany({
      where: { email },
      data: { createdAt: new Date(Date.now() - (ENQUIRY_WINDOW_MINUTES + 1) * 60_000) },
    });

    const allowed = await api.browser().call('/api/v1/website/contact', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(message(email)),
    });

    expect(allowed.status).toBe(201);
  });
});

describe('TP-40 with nowhere to deliver', () => {
  it('refuses rather than accepting a message nobody will ever see', async () => {
    // The state of a database that has been migrated and never seeded, and of a business that
    // has not filled its settings in. Accepting here would be the one failure a contact page
    // must not have: the visitor sees the confirmation, the row is there, and nobody is told.
    await api.prisma.setting.deleteMany({ where: { settingKey: ENQUIRY_TO_KEY } });
    await api.prisma.setting.upsert({
      where: { settingKey: CONTACT_EMAIL_KEY },
      create: { settingKey: CONTACT_EMAIL_KEY, value: '' },
      update: { value: '' },
    });

    const reply = await api.browser().call<{ code: string }>('/api/v1/website/contact', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(message(mine('nowhere'))),
    });

    expect(reply.status).toBe(502);
    expect(reply.body.code).toBe('UPSTREAM_FAILED');
    expect(await api.prisma.enquiry.count({ where: { email: mine('nowhere') } })).toBe(0);

    await api.prisma.setting.upsert({
      where: { settingKey: ENQUIRY_TO_KEY },
      create: { settingKey: ENQUIRY_TO_KEY, value: TEAM },
      update: { value: TEAM },
    });
  });

  it('falls back to the published address when no delivery address is set', async () => {
    await api.prisma.setting.deleteMany({ where: { settingKey: ENQUIRY_TO_KEY } });
    await api.prisma.setting.upsert({
      where: { settingKey: CONTACT_EMAIL_KEY },
      create: { settingKey: CONTACT_EMAIL_KEY, value: TEAM },
      update: { value: TEAM },
    });

    const reply = await api.browser().call<{ enquiryId: string }>('/api/v1/website/contact', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(message(mine('fallback'))),
    });

    expect(reply.status).toBe(201);
    const sent = await api.prisma.outboxMessage.findMany({
      where: { subjectId: reply.body.enquiryId },
      select: { toEmail: true },
    });
    expect(sent[0]?.toEmail).toBe(TEAM);

    await api.prisma.setting.upsert({
      where: { settingKey: ENQUIRY_TO_KEY },
      create: { settingKey: ENQUIRY_TO_KEY, value: TEAM },
      update: { value: TEAM },
    });
  });
});

describe('TP-40 how to reach the team', () => {
  it('publishes the four details a page prints and never where the form delivers', async () => {
    await api.prisma.setting.upsert({
      where: { settingKey: CONTACT_EMAIL_KEY },
      create: { settingKey: CONTACT_EMAIL_KEY, value: 'help@tourpass.test' },
      update: { value: 'help@tourpass.test' },
    });

    const reply = await api.browser().call<{ contact: Record<string, string> }>('/api/v1/website/settings');

    expect(reply.status).toBe(200);
    expect(Object.keys(reply.body.contact).sort()).toEqual(['address', 'email', 'phone', 'whatsapp']);
    expect(reply.body.contact.email).toBe('help@tourpass.test');
    // Where the form delivers is used rather than shown. `TEAM` is the delivery address this
    // suite set, and a public endpoint has no business naming the reservations desk.
    expect(JSON.stringify(reply.body)).not.toContain(TEAM);
  });
});
