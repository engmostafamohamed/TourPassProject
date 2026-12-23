/**
 * The port every email leaves through (`D15`).
 *
 * It carries no provider vocabulary — no API key, no SMTP envelope, no Resend tag — for the same
 * reason `PaymentGateway` carries no Paymob vocabulary (`D28`): the day the provider changes, the
 * change stops at the adapter.
 *
 * **It does not retry and it does not swallow a failure.** A send either returns the provider's
 * own id or throws, and `modules/notifications` decides what that means — because the decision is
 * a business one. A confirmation that vanishes is worse than one that is late, so the row in the
 * outbox is the record and this is only the wire.
 */

/** Dependency-injection key: this is an interface, so Nest needs a token. */
export const MAIL_CLIENT = Symbol('MailClient');

export interface MailMessage {
  /** One address. A transactional email has one recipient by definition. */
  to: string;
  subject: string;
  html: string;
  /**
   * The plain-text alternative, which is not optional in practice: a message with no text part
   * scores worse with every spam filter there is, and some clients show nothing at all.
   */
  text: string;
}

export interface SentMail {
  /**
   * What the provider called it. Stored on the outbox row so a bounce arriving later can be
   * matched to the message that caused it (`TP-53`'s third criterion).
   */
  providerMessageId: string;
}

export interface MailClient {
  send(message: MailMessage): Promise<SentMail>;
}
