import { Injectable } from '@nestjs/common';

import { PrismaService } from '../../../../platform/database/prisma.service.js';
import { PinoLogger } from '../../../../platform/logger/pino.logger.js';

/** What came back about a message we sent, as Resend reports it. */
export interface DeliveryEvent {
  /** `email.bounced`, `email.delivered`, `email.complained`, and others we do not act on. */
  type: string;
  data: {
    /** Resend's own id for the message, which is what `provider_message_id` holds. */
    email_id?: unknown;
    bounce?: { type?: unknown; subType?: unknown } | null;
  };
}

/** What one callback did. `recorded: false` is an ordinary answer, not a failure. */
export interface BounceOutcome {
  recorded: boolean;
  reason?: 'not_a_bounce' | 'no_message_id' | 'unknown_message';
}

/**
 * Records that an email came back — `UC-B14`'s third criterion (`TP-53`).
 *
 * **Matched by the provider's own id, which is why that column exists.** `provider_message_id` is
 * written when a message is sent and is unique; a bounce arrives minutes or hours later carrying
 * nothing else of ours, so without it a bounce could only be guessed at by address and subject.
 * `notifications.prisma` has said so in a comment since `TP-103` and nothing had used it.
 *
 * **Idempotent, because a provider retries.** The update writes the same status and the same
 * reason however many times the callback arrives, and a callback about a message we have no
 * record of changes nothing and is logged rather than refused: two environments sharing one
 * Resend account is the ordinary cause, and a 500 would make Resend retry for ever.
 *
 * Only a bounce is acted on. `email.delivered`, `email.opened` and `email.clicked` are facts
 * about a person reading their post, and storing them would turn the outbox into a tracking
 * table nobody asked for (Law 151 of 2020). A complaint — somebody marking us as spam — is a
 * different fact from a bounce and `outbox_status` has no member for it; it is logged and not
 * recorded as a bounce it is not.
 */
@Injectable()
export class RecordBounceCommand {
  constructor(
    private readonly prisma: PrismaService,
    private readonly logger: PinoLogger,
  ) {}

  async run(event: DeliveryEvent): Promise<BounceOutcome> {
    if (event.type !== 'email.bounced') {
      this.logger.log(`Ignored a delivery event of type ${event.type}`, 'Outbox');

      return { recorded: false, reason: 'not_a_bounce' };
    }

    const messageId = event.data.email_id;
    if (typeof messageId !== 'string' || messageId === '') {
      return { recorded: false, reason: 'no_message_id' };
    }

    const updated = await this.prisma.outboxMessage.updateMany({
      where: { providerMessageId: messageId },
      data: { status: 'bounced', lastError: reasonOf(event) },
    });

    if (updated.count === 0) {
      // Not ours, or ours from another environment. Worth saying once; never worth a 500.
      this.logger.log(`A bounce named a message we have no record of: ${messageId}`, 'Outbox');

      return { recorded: false, reason: 'unknown_message' };
    }

    // The address is deliberately absent from the line. It is in the row, which is where staff
    // read it; a log is copied into chat messages and issue trackers.
    this.logger.log(`Message ${messageId} bounced (${reasonOf(event)})`, 'Outbox');

    return { recorded: true };
  }
}

/**
 * What to put in `last_error`: the bounce's own classification, never its sentence.
 *
 * `Permanent/General` is what staff need — it says the address is dead rather than the mailbox
 * full — while the provider's message quotes the receiving server verbatim and can carry the
 * recipient's name and internal hostnames. The same rule the dispatcher follows for a failure.
 */
function reasonOf(event: DeliveryEvent): string {
  const bounce = event.data.bounce ?? {};
  const kind = typeof bounce.type === 'string' ? bounce.type : 'unknown';
  const detail = typeof bounce.subType === 'string' ? bounce.subType : undefined;

  return detail === undefined ? `bounce:${kind}` : `bounce:${kind}/${detail}`;
}
