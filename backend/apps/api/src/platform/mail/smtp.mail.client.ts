import { DomainError } from '@tourpass/shared';
import nodemailer, { type Transporter } from 'nodemailer';

import type { MailClient, MailMessage, SentMail } from './mail.client.js';
import type { MailSettings } from './mail.settings.js';

/**
 * Development, CI and **staging** (`D15`).
 *
 * Staging is on this adapter on purpose and not to save money: `CLAUDE.md` requires that staging
 * never holds real personal data, so staging must not be *able* to email a real person. A test
 * booking that mails a real customer is exactly the accident this prevents. Mailpit accepts
 * everything, delivers nothing and shows it all in a web page, which is also what lets the three
 * "QA on staging" sub-tasks check what an email said without a domain existing.
 *
 * `nodemailer` because Node has no SMTP client and that is not fifteen lines (`D29`).
 */
export class SmtpMailClient implements MailClient {
  private readonly from: string;
  private readonly transporter: Transporter;

  constructor(settings: MailSettings) {
    if (!settings.smtpUrl) {
      throw new Error('SmtpMailClient needs SMTP_URL.');
    }
    this.from = settings.from;
    this.transporter = nodemailer.createTransport(settings.smtpUrl);
  }

  async send(message: MailMessage): Promise<SentMail> {
    try {
      const info = await this.transporter.sendMail({
        from: this.from,
        to: message.to,
        subject: message.subject,
        html: message.html,
        text: message.text,
      });

      return { providerMessageId: info.messageId };
    } catch (error) {
      // The message names the host and sometimes the credentials, so only the error's own name
      // travels — the same rule `/health` follows for the bucket (`TP-452`).
      throw new DomainError('UPSTREAM_FAILED', 'The SMTP server did not accept the message.', {
        provider: error instanceof Error ? error.name : 'unknown',
      });
    }
  }
}
