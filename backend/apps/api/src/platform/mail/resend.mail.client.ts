import { DomainError } from '@tourpass/shared';

import type { MailClient, MailMessage, SentMail } from './mail.client.js';
import type { MailSettings } from './mail.settings.js';

/** Resend's send endpoint. One POST, which is why the `resend` package is declined (`D29`). */
const SEND_URL = 'https://api.resend.com/emails';

/**
 * Production's transport (`D15`).
 *
 * `fetch` and nothing else: sending is one POST with a JSON body and a bearer token, and a
 * package to wrap that is a version to track for fifteen lines — `D41`'s ruling, already applied
 * to `nestjs-pino` and `@nestjs/terminus`.
 *
 * **No `@Injectable()` and no constructor parameter property**, so `MailModule` builds it with a
 * factory. The same rule as `StorageClient` (`TP-452`): Node's type stripping refuses a parameter
 * property and cannot strip a decorator, and a script that has to send something must be able to
 * load this file.
 */
export class ResendMailClient implements MailClient {
  private readonly from: string;
  private readonly apiKey: string;

  constructor(settings: MailSettings) {
    if (!settings.apiKey) {
      throw new Error('ResendMailClient needs RESEND_API_KEY.');
    }
    this.from = settings.from;
    this.apiKey = settings.apiKey;
  }

  async send(message: MailMessage): Promise<SentMail> {
    const response = await fetch(SEND_URL, {
      method: 'POST',
      headers: {
        authorization: `Bearer ${this.apiKey}`,
        'content-type': 'application/json',
      },
      body: JSON.stringify({
        from: this.from,
        to: [message.to],
        subject: message.subject,
        html: message.html,
        text: message.text,
      }),
    });

    // The body is read either way: Resend explains a refusal in it, and that sentence is the only
    // thing a developer has to go on. The address is deliberately not logged with it.
    const body: unknown = await response.json().catch(() => null);

    if (!response.ok) {
      throw new DomainError('UPSTREAM_FAILED', `Resend answered ${String(response.status)}.`, {
        status: response.status,
        provider: resendMessage(body),
      });
    }

    const id = resendId(body);
    if (!id) {
      throw new DomainError('UPSTREAM_FAILED', 'Resend accepted the message and named no id.');
    }

    return { providerMessageId: id };
  }
}

function resendId(body: unknown): string | undefined {
  if (typeof body !== 'object' || body === null) return undefined;
  const id = (body as { id?: unknown }).id;
  return typeof id === 'string' && id !== '' ? id : undefined;
}

function resendMessage(body: unknown): string | undefined {
  if (typeof body !== 'object' || body === null) return undefined;
  const message = (body as { message?: unknown }).message;
  return typeof message === 'string' ? message : undefined;
}
