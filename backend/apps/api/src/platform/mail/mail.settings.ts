/**
 * How this process sends email, read off the environment (`D15`).
 *
 * **No imports on purpose**, the same rule as `storage.settings.ts`: a script that has to send
 * something can load this file without pulling a decorator or a `.js` specifier that resolves to
 * a `.ts` file into an ES module.
 *
 * `env.schema.ts` is what refuses a half-set transport at startup. This only reports what is
 * there.
 */

/** Resend in production, SMTP everywhere else — including staging, which reaches nobody (`D15`). */
export type MailTransport = 'resend' | 'smtp';

export interface MailSettings {
  transport: MailTransport;
  /** The `From` header, as a person reads it: `TourPass <no-reply@tourpass.com>`. */
  from: string;
  /** Resend's bearer token. Only ever set when `transport` is `resend`. */
  apiKey?: string;
  /** `smtp://mailpit:1025`. Only ever set when `transport` is `smtp`. */
  smtpUrl?: string;
}

/**
 * `undefined` when nothing is configured, which is a state this build supports.
 *
 * The API starts and `/health` says email is skipped, the same shape as a bucket that is not
 * configured (`TP-452`) and as `SENTRY_DSN` (`D41`). CI configures no mail server, so that is the
 * state the whole suite runs in and it has to be a state that works.
 */
export function mailSettings(env: Record<string, string | undefined>): MailSettings | undefined {
  const transport = trimmed(env['MAIL_TRANSPORT']);
  const from = trimmed(env['MAIL_FROM']);

  if (!transport || !from) return undefined;

  if (transport === 'resend') {
    const apiKey = trimmed(env['RESEND_API_KEY']);
    return apiKey ? { transport, from, apiKey } : undefined;
  }

  if (transport === 'smtp') {
    const smtpUrl = trimmed(env['SMTP_URL']);
    return smtpUrl ? { transport, from, smtpUrl } : undefined;
  }

  return undefined;
}

/** A blank variable means it was not set (`TP-93`). */
function trimmed(value: string | undefined): string | undefined {
  const text = value?.trim();
  return text === '' ? undefined : text;
}
