import { describe, expect, it } from 'vitest';

import type { MailMessage } from './mail.client.js';
import type { MailSettings } from './mail.settings.js';
import { SmtpMailClient } from './smtp.mail.client.js';

/** Inputs to a test, not configuration. Port 1 is reserved and refuses at once. */
const NOWHERE: MailSettings = {
  transport: 'smtp',
  from: 'TourPass <no-reply@tourpass.test>',
  smtpUrl: 'smtp://127.0.0.1:1',
};

const MESSAGE: MailMessage = {
  to: 'nadia.farouk@example.com',
  subject: 'Booking confirmed',
  html: '<p>Your booking is confirmed.</p>',
  text: 'Your booking is confirmed.',
};

describe('SmtpMailClient', () => {
  it('refuses to exist without the address it needs', () => {
    expect(() => new SmtpMailClient({ ...NOWHERE, smtpUrl: undefined })).toThrow(/SMTP_URL/);
  });

  it('turns a server it cannot reach into one error the outbox understands', async () => {
    // Not a crash and not a silent success: `afterFailure` decides what happens next, and it
    // can only do that if the send throws.
    await expect(new SmtpMailClient(NOWHERE).send(MESSAGE)).rejects.toMatchObject({
      code: 'UPSTREAM_FAILED',
    });
  });

  it('never puts the server, the credentials or the recipient in the error', async () => {
    const error = (await new SmtpMailClient(NOWHERE)
      .send(MESSAGE)
      .catch((caught: unknown) => caught)) as Error & { details?: { provider?: string } };

    // An SMTP failure names the host in its message and, when authentication fails, sometimes
    // the user. Only the error's own name travels — the rule `/health` follows for the bucket.
    const everything = JSON.stringify({ message: error.message, details: error.details });
    expect(everything).not.toContain('127.0.0.1');
    expect(everything).not.toContain(MESSAGE.to);
    expect(error.details?.provider).toMatch(/^[A-Za-z]+$/u);
  });
});
