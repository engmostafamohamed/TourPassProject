import { afterEach, describe, expect, it, vi } from 'vitest';

import type { MailMessage } from './mail.client.js';
import type { MailSettings } from './mail.settings.js';
import { ResendMailClient } from './resend.mail.client.js';

/** Inputs to a test, not configuration: nothing here is read by the product. */
const SETTINGS: MailSettings = {
  transport: 'resend',
  from: 'TourPass <no-reply@tourpass.test>',
  apiKey: 'a-key',
};

const MESSAGE: MailMessage = {
  to: 'nadia.farouk@example.com',
  subject: 'Booking confirmed',
  html: '<p>Your booking is confirmed.</p>',
  text: 'Your booking is confirmed.',
};

/** Answers one `fetch` with whatever Resend is pretending to say. */
function answerWith(status: number, body: unknown): ReturnType<typeof vi.fn> {
  const fetchMock = vi.fn().mockResolvedValue({
    ok: status >= 200 && status < 300,
    status,
    json: () => Promise.resolve(body),
  });
  vi.stubGlobal('fetch', fetchMock);

  return fetchMock;
}

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('ResendMailClient', () => {
  it('refuses to exist without the key it needs', () => {
    // Rather than building and failing on the first send, which is the one that matters.
    expect(() => new ResendMailClient({ ...SETTINGS, apiKey: undefined })).toThrow(/RESEND_API_KEY/);
  });

  it('sends the message and answers with the provider\u2019s own id', async () => {
    const fetchMock = answerWith(200, { id: 'abc-123' });

    const sent = await new ResendMailClient(SETTINGS).send(MESSAGE);

    expect(sent).toEqual({ providerMessageId: 'abc-123' });

    const [, init] = fetchMock.mock.calls[0] as [string, { headers: Record<string, string>; body: string }];
    expect(init.headers['authorization']).toBe('Bearer a-key');
    expect(JSON.parse(init.body)).toEqual({
      from: SETTINGS.from,
      to: [MESSAGE.to],
      subject: MESSAGE.subject,
      html: MESSAGE.html,
      text: MESSAGE.text,
    });
  });

  it('sends the sender from the settings, never a sender of its own', async () => {
    const fetchMock = answerWith(200, { id: 'abc-123' });

    await new ResendMailClient({ ...SETTINGS, from: 'Someone Else <a@b.test>' }).send(MESSAGE);

    const [, init] = fetchMock.mock.calls[0] as [string, { body: string }];
    expect((JSON.parse(init.body) as { from: string }).from).toBe('Someone Else <a@b.test>');
  });

  it('throws when Resend refuses, and passes on what it said', async () => {
    answerWith(422, { message: 'The from address is not verified.' });

    await expect(new ResendMailClient(SETTINGS).send(MESSAGE)).rejects.toMatchObject({
      code: 'UPSTREAM_FAILED',
      details: { status: 422, provider: 'The from address is not verified.' },
    });
  });

  it('throws when Resend accepts the message and names no id', async () => {
    // Without an id a bounce arriving later cannot be matched to the message that caused it,
    // so there is nothing to record and calling it sent would be a lie.
    answerWith(200, {});

    await expect(new ResendMailClient(SETTINGS).send(MESSAGE)).rejects.toMatchObject({
      code: 'UPSTREAM_FAILED',
    });
  });

  it('throws rather than crashing when the answer is not JSON at all', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({
        ok: false,
        status: 502,
        json: () => Promise.reject(new Error('Unexpected token < in JSON')),
      }),
    );

    // A proxy's HTML error page is a normal thing to receive from the internet.
    await expect(new ResendMailClient(SETTINGS).send(MESSAGE)).rejects.toMatchObject({
      code: 'UPSTREAM_FAILED',
      details: { status: 502 },
    });
  });

  it('never puts the key or the recipient in the error', async () => {
    answerWith(500, { message: 'Internal error' });

    const error = (await new ResendMailClient(SETTINGS)
      .send(MESSAGE)
      .catch((caught: unknown) => caught)) as Error & { details?: unknown };

    // An error travels into a log and sometimes into Sentry. The address belongs to a person
    // (Law 151 of 2020) and the key belongs to nobody but this server. `message` is checked
    // alongside `details` because an Error's message is not enumerable, so stringifying the
    // error alone would pass whatever it said.
    const everything = JSON.stringify({ message: error.message, details: error.details });
    expect(everything).not.toContain('a-key');
    expect(everything).not.toContain(MESSAGE.to);
  });
});
