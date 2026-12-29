import { randomUUID } from 'node:crypto';

import { DomainError } from '@tourpass/shared';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';

import { DispatchOutboxCommand } from '../../src/modules/notifications/application/commands/dispatch-outbox.command.js';
import {
  NotifyCommand,
  type Notification,
} from '../../src/modules/notifications/application/commands/notify.command.js';
import { MAX_ATTEMPTS } from '../../src/modules/notifications/domain/retry.js';
import { PinoLogger } from '../../src/platform/logger/index.js';
import type { MailClient, MailMessage, SentMail } from '../../src/platform/mail/index.js';
import { startApi, type TestApi } from '../setup/test-app.js';

/**
 * `TP-103`: the outbox, end to end, against a real PostgreSQL.
 *
 * What a unit test cannot reach is all of it: that a message written inside a transaction that
 * rolls back leaves **no row**, that two dispatchers running at once never send one message
 * twice, and that a failure really does come back a minute later rather than being lost.
 *
 * **No mail server is involved and none is needed.** CI configures no transport at all
 * (`MAIL_TRANSPORT` is unset there), so the client is handed in — the real
 * `DispatchOutboxCommand`, the real `PrismaService`, a stub on the wire. What is under test here
 * is the table.
 */
let api: TestApi;
let notify: NotifyCommand;

/**
 * Every row this file writes is dated an hour ahead, and every dispatch is asked for a `now` past
 * that.
 *
 * Not a convenience: `dispatch-outbox` runs **every minute**, so a worker left running on the
 * developer's machine would claim and send these rows out from under the test. Asking for a
 * message that is not due until an hour from now makes the suite immune to whatever happens to be
 * running — the same lesson as `TP-92`'s dead-letter test, which consumed the product's own
 * queue and failed about half the time.
 */
const HOUR_AHEAD = new Date(Date.now() + 3_600_000);
const DUE = new Date(HOUR_AHEAD.getTime() + 1_000);

/**
 * The booking these messages are about. `subject_id` is a `uuid` column pointing at the row, not
 * at its human reference — the reference is in the payload, where the customer reads it.
 */
const BOOKING_ID = randomUUID();

/** Addresses this run owns, so the cleanup cannot touch anybody else's row. */
const MAILBOX = `tp103-${String(Date.now())}`;
const address = (who: string): string => `${who}.${MAILBOX}@example.com`;

const CONFIRMATION: Notification = {
  template: 'booking_confirmed',
  payload: {
    reference: 'TP-TEST-0001',
    firstName: 'Nadia',
    programme: { en: 'Luxor and Aswan', ar: 'الأقصر وأسوان' },
    startDate: '2026-12-26',
    currency: 'USD',
    totalMinor: 138_000,
    paidMinor: 27_600,
    balanceMinor: 110_400,
    balanceDueOn: '2026-12-12',
    tripUrl: 'https://app.tourpass.test/trips/TP-TEST-0001',
    // Required rather than optional on purpose (`TP-371`): the template defaults it to null, but
    // a caller has to say so, or a new one forgets and sends a confirmation with no invoice on it.
    invoiceNumber: null,
  },
};

/** A client that accepts everything and remembers what it was given. */
function acceptingClient(): MailClient & { sent: MailMessage[] } {
  const sent: MailMessage[] = [];

  return {
    sent,
    send(message: MailMessage): Promise<SentMail> {
      sent.push(message);

      return Promise.resolve({ providerMessageId: `fake-${String(sent.length)}-${String(Math.random())}` });
    },
  };
}

/** A client that refuses everything, the way a provider having a bad minute does. */
function refusingClient(): MailClient {
  return {
    send(): Promise<SentMail> {
      return Promise.reject(new DomainError('UPSTREAM_FAILED', 'The provider said no.'));
    },
  };
}

/** The real command, on the real database, with the wire handed in. */
function dispatcherWith(mail: MailClient | undefined): DispatchOutboxCommand {
  return new DispatchOutboxCommand(api.prisma, mail, api.get(PinoLogger));
}

/** Writes one message, due an hour from now, and answers its id. */
async function waiting(
  to: string,
  locale: 'en' | 'ar' = 'en',
  notification: Notification = CONFIRMATION,
): Promise<string> {
  const id = await api.prisma.$transaction((tx) =>
    notify.run(
      tx,
      { recipient: { email: to, locale }, subject: { kind: 'booking', id: BOOKING_ID } },
      notification,
    ),
  );
  await api.prisma.outboxMessage.update({ where: { id }, data: { nextTryAt: HOUR_AHEAD } });

  return id;
}

const read = (id: string) => api.prisma.outboxMessage.findUniqueOrThrow({ where: { id } });

beforeAll(async () => {
  api = await startApi();
  notify = api.get(NotifyCommand);
});

beforeEach(async () => {
  // **The whole table, not only this suite's mailbox.** The dispatcher claims everything that is
  // due — that is the behaviour under test, not a shortcut — so `claimed: 1` is a claim about the
  // table and not about one address. Every other suite deletes the rows it writes, and it is
  // still not enough: `ExpireHoldsJob`, which three suites run, acts on the **seed's** own lapsed
  // October hold as well as on their fixtures, and writes a `hold_expired` message addressed to a
  // seeded customer that no suite created and no suite can match by prefix. So this is the one
  // file that needs the table to itself, and it takes it rather than counting on everyone else.
  await api.prisma.outboxMessage.deleteMany();
});

afterAll(async () => {
  await api.prisma.outboxMessage.deleteMany();
  await api.close();
});

describe('TP-103 writing a message', () => {
  it('writes it in the caller\u2019s transaction, so a rollback takes it with them', async () => {
    const to = address('rolled-back');

    await expect(
      api.prisma.$transaction(async (tx) => {
        await notify.run(
          tx,
          { recipient: { email: to, locale: 'en' }, subject: { kind: 'booking', id: BOOKING_ID } },
          CONFIRMATION,
        );

        // Whatever the caller was doing failed after the message was written. A send that had
        // already gone out could not be taken back; a row can.
        throw new Error('the caller failed');
      }),
    ).rejects.toThrow('the caller failed');

    expect(await api.prisma.outboxMessage.count({ where: { toEmail: to } })).toBe(0);
  });

  it('leaves it pending, with no attempt spent', async () => {
    const id = await waiting(address('pending'));
    const message = await read(id);

    expect(message).toMatchObject({ status: 'pending', attempts: 0, sentAt: null, providerMessageId: null });
    expect(message.template).toBe('booking_confirmed');
  });

  it('records the language the message was written in, not the one it is sent in', async () => {
    // The customer may change their preference before the job runs. The confirmation for the
    // booking they made belongs in the language they made it in.
    expect(await read(await waiting(address('arabic'), 'ar'))).toMatchObject({ locale: 'ar' });
  });
});

describe('TP-103 sending what is waiting', () => {
  it('sends it and records what the provider called it', async () => {
    const id = await waiting(address('sent'));
    const mail = acceptingClient();

    const report = await dispatcherWith(mail).run(DUE);

    expect(report).toMatchObject({ claimed: 1, sent: 1, failed: 0, skipped: false });
    expect(mail.sent[0]?.to).toBe(address('sent'));
    expect(mail.sent[0]?.subject).toContain('TP-TEST-0001');

    const message = await read(id);
    expect(message.status).toBe('sent');
    expect(message.sentAt).not.toBeNull();
    expect(message.providerMessageId).toMatch(/^fake-/u);
  });

  it('writes it in the language on the row', async () => {
    await waiting(address('en-reader'), 'en');
    await waiting(address('ar-reader'), 'ar');
    const mail = acceptingClient();

    await dispatcherWith(mail).run(DUE);

    const english = mail.sent.find((message) => message.to === address('en-reader'));
    const arabic = mail.sent.find((message) => message.to === address('ar-reader'));

    expect(english?.html).toContain('dir="ltr"');
    expect(arabic?.html).toContain('dir="rtl"');
    expect(arabic?.text).toMatch(/[\u0600-\u06FF]/u);
  });

  it('leaves a message that is not due yet alone', async () => {
    const id = await waiting(address('not-due'));
    const mail = acceptingClient();

    // An hour before it is due, which is also every minute the cron runs before then.
    const report = await dispatcherWith(mail).run(new Date(HOUR_AHEAD.getTime() - 60_000));

    expect(report.claimed).toBe(0);
    expect(mail.sent).toHaveLength(0);
    expect(await read(id)).toMatchObject({ status: 'pending', attempts: 0 });
  });

  it('claims nothing at all when there is no transport, and spends no attempt', async () => {
    // The state CI runs in, and a clone that has copied `.env.example` as it stands. Claiming
    // would burn all four attempts within a quarter of an hour and mark every message `failed`.
    const id = await waiting(address('no-transport'));

    expect(await dispatcherWith(undefined).run(DUE)).toEqual({
      claimed: 0,
      sent: 0,
      failed: 0,
      skipped: true,
    });
    expect(await read(id)).toMatchObject({ status: 'pending', attempts: 0 });
  });
});

describe('TP-103 a send that fails', () => {
  it('counts the attempt, keeps the message, and asks again in a minute', async () => {
    const id = await waiting(address('retried'));

    const report = await dispatcherWith(refusingClient()).run(DUE);
    expect(report).toMatchObject({ claimed: 1, sent: 0, failed: 1 });

    const message = await read(id);
    expect(message.status).toBe('pending');
    expect(message.attempts).toBe(1);
    expect(message.lastError).toBe('UPSTREAM_FAILED');
    expect(message.sentAt).toBeNull();
    // A minute later, not at once: most failures are one bad minute, and retrying immediately
    // is how a small outage becomes a large one.
    expect(message.nextTryAt.getTime()).toBe(DUE.getTime() + 60_000);
  });

  it('goes through the next time, and the failure stops being the last word', async () => {
    const id = await waiting(address('recovered'));

    await dispatcherWith(refusingClient()).run(DUE);
    const after = await dispatcherWith(acceptingClient()).run(new Date(DUE.getTime() + 60_000));

    expect(after).toMatchObject({ claimed: 1, sent: 1 });
    expect(await read(id)).toMatchObject({ status: 'sent', attempts: 2, lastError: null });
  });

  it('gives up after every attempt, and never tries again', async () => {
    const id = await waiting(address('given-up'));
    const dispatcher = dispatcherWith(refusingClient());

    let at = DUE;
    for (let attempt = 0; attempt < MAX_ATTEMPTS; attempt += 1) {
      await dispatcher.run(at);
      at = new Date((await read(id)).nextTryAt.getTime());
    }

    expect(await read(id)).toMatchObject({ status: 'failed', attempts: MAX_ATTEMPTS });

    // `failed` is a row somebody can see and act on, not a message that quietly keeps costing
    // the provider's rate limit.
    const again = await dispatcherWith(acceptingClient()).run(new Date(at.getTime() + 86_400_000));
    expect(again.claimed).toBe(0);
  });

  it('does not let one bad message stop the rest of the batch', async () => {
    // A payload written by an older build, which the template refuses to render.
    const broken = await waiting(address('broken'));
    await api.prisma.outboxMessage.update({
      where: { id: broken },
      data: { payload: { nothing: 'useful' } },
    });
    const fine = await waiting(address('fine'));

    const report = await dispatcherWith(acceptingClient()).run(DUE);

    expect(report).toMatchObject({ claimed: 2, sent: 1, failed: 1 });
    expect(await read(fine)).toMatchObject({ status: 'sent' });
    expect(await read(broken)).toMatchObject({ status: 'pending', attempts: 1, lastError: 'ZodError' });
  });
});

describe('TP-103 two workers at once', () => {
  it('never sends one message twice', async () => {
    // `D13`'s argument, applied here: a dispatcher that reads and then writes is right with one
    // instance and silently wrong with two — and "silently wrong" is a customer receiving their
    // confirmation twice. The claim is one statement for exactly this reason.
    const count = 6;
    for (let n = 0; n < count; n += 1) await waiting(address(`racer-${String(n)}`));

    const first = acceptingClient();
    const second = acceptingClient();
    const reports = await Promise.all([dispatcherWith(first).run(DUE), dispatcherWith(second).run(DUE)]);

    // Every message went exactly once, however the two runs divided them.
    expect(first.sent.length + second.sent.length).toBe(count);
    expect(reports[0].claimed + reports[1].claimed).toBe(count);

    const addresses = [...first.sent, ...second.sent].map((message) => message.to);
    expect(new Set(addresses).size).toBe(count);

    const rows = await api.prisma.outboxMessage.findMany({ where: { toEmail: { contains: MAILBOX } } });
    expect(rows.every((row) => row.status === 'sent' && row.attempts === 1)).toBe(true);
  });
});
