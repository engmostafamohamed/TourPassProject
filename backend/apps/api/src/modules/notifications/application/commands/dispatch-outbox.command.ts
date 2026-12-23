import { Inject, Injectable } from '@nestjs/common';
import { isDomainError, isLanguage, DEFAULT_LANGUAGE } from '@tourpass/shared';

import { PrismaService } from '../../../../platform/database/prisma.service.js';
import { PinoLogger } from '../../../../platform/logger/pino.logger.js';
import { MAIL_CLIENT, type MailClient } from '../../../../platform/mail/index.js';
import { afterFailure } from '../../domain/retry.js';
import type { OutboxTemplateKey } from '../../domain/template-key.js';
import { renderEmail } from '../../infrastructure/templates/index.js';

/**
 * How many messages one run takes.
 *
 * Small on purpose. A run holds its claimed rows for `LEASE_MINUTES`, so a large batch that dies
 * half way through delays everything it had claimed; and a provider that has started refusing
 * should be found out after a few messages rather than after a hundred.
 */
const BATCH = 25;

/**
 * How long a claimed message stays claimed.
 *
 * The claim pushes `next_try_at` this far ahead, so a worker that is killed mid-send does not
 * strand its messages for ever — they come back by themselves. Long enough that a slow provider
 * is not sent the same message twice, short enough that nobody waits an hour for a confirmation.
 */
const LEASE_MINUTES = 5;

/** What one run did, for the job's log line and for a test to assert on. */
export interface DispatchReport {
  claimed: number;
  sent: number;
  failed: number;
  /** True when there is no transport configured, so nothing was claimed at all. */
  skipped: boolean;
}

/** One claimed row, as PostgreSQL returns it. */
interface ClaimedMessage {
  id: string;
  template: OutboxTemplateKey;
  to_email: string;
  locale: string;
  payload: unknown;
  attempts: number;
}

/**
 * Sends what is waiting in the outbox.
 *
 * **It claims before it sends**, in one statement: a message is only ever in flight from one
 * worker. `FOR UPDATE SKIP LOCKED` is what makes that true with any number of workers, and this
 * product is deliberately built to run more than one (`D13`) — a dispatcher that reads then
 * writes is right with one instance and silently wrong with two, which is a customer receiving
 * their confirmation twice.
 *
 * **Delivery is at least once, never exactly once**, and that is a property of the world rather
 * than of this code: a provider can accept a message and the write that records it can then fail.
 * Sending a confirmation twice is a nuisance; losing it is a customer who paid and heard nothing,
 * so the trade is made in that direction and stated here rather than discovered later.
 */
@Injectable()
export class DispatchOutboxCommand {
  constructor(
    private readonly prisma: PrismaService,
    @Inject(MAIL_CLIENT) private readonly mail: MailClient | undefined,
    private readonly logger: PinoLogger,
  ) {}

  async run(now: Date = new Date()): Promise<DispatchReport> {
    // Nothing is claimed when there is no transport. Claiming would burn an attempt each run and
    // mark every waiting message `failed` within a quarter of an hour — on a developer's machine
    // and in CI, where no mail server is configured at all and the API still has to work.
    if (!this.mail) return { claimed: 0, sent: 0, failed: 0, skipped: true };

    const messages = await this.claim(now);
    let sent = 0;
    let failed = 0;

    for (const message of messages) {
      const ok = await this.deliver(this.mail, message, now);
      if (ok) sent += 1;
      else failed += 1;
    }

    return { claimed: messages.length, sent, failed, skipped: false };
  }

  /**
   * Takes the due messages for this worker and counts the attempt in the same statement.
   *
   * The attempt is counted **before** the send, not after it: a send that crashes the process
   * between the two would otherwise be free, and a message that crashes the worker every time
   * would be retried for ever.
   */
  private async claim(now: Date): Promise<ClaimedMessage[]> {
    const leaseUntil = new Date(now.getTime() + LEASE_MINUTES * 60_000);

    return this.prisma.$queryRaw<ClaimedMessage[]>`
      UPDATE outbox_messages
         SET attempts = attempts + 1,
             next_try_at = ${leaseUntil}
       WHERE id IN (
         SELECT id
           FROM outbox_messages
          WHERE status = 'pending'
            AND next_try_at <= ${now}
          ORDER BY next_try_at
          LIMIT ${BATCH}
            FOR UPDATE SKIP LOCKED
       )
      RETURNING id, template, to_email, locale, payload, attempts
    `;
  }

  /** Renders and sends one message, and records what happened. Answers whether it went. */
  private async deliver(mail: MailClient, message: ClaimedMessage, now: Date): Promise<boolean> {
    try {
      const language = isLanguage(message.locale) ? message.locale : DEFAULT_LANGUAGE;
      const email = await renderEmail(message.template, message.payload, language);
      const { providerMessageId } = await mail.send({
        to: message.to_email,
        subject: email.subject,
        html: email.html,
        text: email.text,
      });

      await this.prisma.outboxMessage.update({
        where: { id: message.id },
        data: { status: 'sent', sentAt: now, providerMessageId, lastError: null },
      });

      return true;
    } catch (error) {
      await this.recordFailure(message, error, now);

      return false;
    }
  }

  private async recordFailure(message: ClaimedMessage, error: unknown, now: Date): Promise<void> {
    const decision = afterFailure(message.attempts, now);

    await this.prisma.outboxMessage.update({
      where: { id: message.id },
      data: decision.giveUp
        ? { status: 'failed', lastError: nameOf(error) }
        : { status: 'pending', nextTryAt: decision.nextTryAt, lastError: nameOf(error) },
    });

    // The row keeps a name; the log keeps the detail. A provider's own message names the host
    // and sometimes a credential, and the row is read in the admin.
    this.logger.error(
      `Outbox message ${message.id} (${message.template}) failed on attempt ${String(message.attempts)}${
        decision.giveUp ? ' and will not be tried again' : ''
      }`,
      error instanceof Error ? error.stack : undefined,
      'Outbox',
    );
  }
}

/** What to put in `last_error`: the failure's name, never its sentence. */
function nameOf(error: unknown): string {
  if (isDomainError(error)) return error.code;

  return error instanceof Error ? error.name : 'unknown';
}
