import { describe, expect, it } from 'vitest';

import { mailSettings } from './mail.settings.js';

/**
 * **Nothing in this file is configuration.** Every value below is an input to a test, chosen so
 * that reading it back out proves where it came from — the same note `s3.client.spec.ts` carries.
 * No address, key or sender is written into the code: moving `MAIL_TRANSPORT` moves the behaviour
 * with nothing rebuilt.
 */
const FROM = 'TourPass <no-reply@tourpass.test>';

describe('mailSettings', () => {
  it('is nothing at all when the environment names no transport', () => {
    // CI configures no mail server, and so does a developer who has not copied `.env.example`.
    // The API has to start in that state, because the outbox is what keeps the message safe.
    expect(mailSettings({})).toBeUndefined();
  });

  it('reads Resend from three variables', () => {
    expect(mailSettings({ MAIL_TRANSPORT: 'resend', MAIL_FROM: FROM, RESEND_API_KEY: 'a-key' })).toEqual({
      transport: 'resend',
      from: FROM,
      apiKey: 'a-key',
    });
  });

  it('reads SMTP from three variables', () => {
    expect(
      mailSettings({ MAIL_TRANSPORT: 'smtp', MAIL_FROM: FROM, SMTP_URL: 'smtp://mail.test:1025' }),
    ).toEqual({ transport: 'smtp', from: FROM, smtpUrl: 'smtp://mail.test:1025' });
  });

  it('follows the environment: one variable, two transports', () => {
    const both = { MAIL_FROM: FROM, RESEND_API_KEY: 'a-key', SMTP_URL: 'smtp://mail.test:1025' };

    // Staging and production differ by this word alone. Nothing is compiled in either way.
    expect(mailSettings({ ...both, MAIL_TRANSPORT: 'smtp' })?.transport).toBe('smtp');
    expect(mailSettings({ ...both, MAIL_TRANSPORT: 'resend' })?.transport).toBe('resend');
  });

  it('carries only the credential its own transport uses', () => {
    const both = { MAIL_FROM: FROM, RESEND_API_KEY: 'a-key', SMTP_URL: 'smtp://mail.test:1025' };

    // An adapter that could read the other one's credential is an adapter that could use it.
    expect(mailSettings({ ...both, MAIL_TRANSPORT: 'resend' })).not.toHaveProperty('smtpUrl');
    expect(mailSettings({ ...both, MAIL_TRANSPORT: 'smtp' })).not.toHaveProperty('apiKey');
  });

  it.each([
    ['a transport with no sender', { MAIL_TRANSPORT: 'smtp', SMTP_URL: 'smtp://mail.test:1025' }],
    ['Resend with no key', { MAIL_TRANSPORT: 'resend', MAIL_FROM: FROM }],
    ['SMTP with no address', { MAIL_TRANSPORT: 'smtp', MAIL_FROM: FROM }],
    ['a transport nobody wrote an adapter for', { MAIL_TRANSPORT: 'carrier-pigeon', MAIL_FROM: FROM }],
  ])('is nothing at all for %s', (_case, env) => {
    // Half a configuration is worse than none: it starts, and fails on the first send.
    // `env.schema.ts` is what refuses these outright at startup; this only reports.
    expect(mailSettings(env)).toBeUndefined();
  });

  it.each(['', '   '])('treats a blank variable as an absent one (%j)', (blank) => {
    // Every source renders "unset" as the empty string — `KEY=` in a dotenv file, `${KEY:-}` in
    // compose, an unset secret in a GitHub Actions `env:` block (`TP-93`).
    expect(mailSettings({ MAIL_TRANSPORT: blank, MAIL_FROM: FROM })).toBeUndefined();
    expect(
      mailSettings({ MAIL_TRANSPORT: 'resend', MAIL_FROM: FROM, RESEND_API_KEY: blank }),
    ).toBeUndefined();
  });
});
