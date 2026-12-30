import { Injectable } from '@nestjs/common';

import type { PrismaTransaction } from '../../../../platform/database/index.js';
import { languageFor, type Recipient } from '../../domain/recipient.js';
import type { OutboxSubjectKind } from '../../domain/template-key.js';
import type {
  BalanceDuePayload,
  BookingConfirmedPayload,
  EnquiryReceivedPayload,
  HoldExpiredPayload,
  PasswordResetCodePayload,
  PaymentReceiptPayload,
  SeatAvailablePayload,
  SignInLinkPayload,
  StaffInvitePayload,
  StaffLockedPayload,
} from '../../infrastructure/templates/index.js';

/**
 * One message, with the payload its own template asks for.
 *
 * A discriminated union rather than `payload: unknown`, so a caller that sends a booking
 * reference to the sign-in template fails to compile. The template parses it again when it
 * renders, because by then it has been through a `jsonb` column — but the first line of defence
 * is the call site, where the mistake is actually made.
 */
export type Notification =
  | { template: 'booking_confirmed'; payload: BookingConfirmedPayload }
  | { template: 'payment_receipt'; payload: PaymentReceiptPayload }
  | { template: 'balance_due'; payload: BalanceDuePayload }
  | { template: 'sign_in_link'; payload: SignInLinkPayload }
  | { template: 'password_reset_code'; payload: PasswordResetCodePayload }
  | { template: 'seat_available'; payload: SeatAvailablePayload }
  | { template: 'hold_expired'; payload: HoldExpiredPayload }
  | { template: 'staff_locked'; payload: StaffLockedPayload }
  | { template: 'staff_invite'; payload: StaffInvitePayload }
  | { template: 'enquiry_received'; payload: EnquiryReceivedPayload };

export interface NotifyInput {
  /** Who it goes to, and whatever their row says about language. */
  recipient: Recipient;
  /** What this message is about, so the admin can show it beside the thing it concerns. */
  subject: { kind: OutboxSubjectKind; id: string };
}

/**
 * Writes a message into the outbox. **It sends nothing.**
 *
 * This is the whole of `D36`'s transactional outbox, and the separation is the point: the row is
 * written in the same transaction as the thing that caused it, so a confirmed booking and its
 * confirmation cannot disagree. A send inside the transaction could succeed and then be rolled
 * back — an email about a booking that does not exist — or fail and roll back a booking somebody
 * has paid for. Neither is recoverable; a row waiting to be sent is.
 *
 * **Nothing here stops the same message being written twice**, on purpose: whether a confirmation
 * is owed is the caller's question, not this module's. `TP-101` already ignores a repeated webhook
 * by its `providerEventId`, and `TP-53`'s reminders are kept to one each by
 * `BalanceReminder`'s own `@@unique([bookingId, kind])`. A guard here would be a second opinion
 * about a rule somebody else owns, which this repository has paid for five times.
 */
@Injectable()
export class NotifyCommand {
  async run(tx: PrismaTransaction, input: NotifyInput, notification: Notification): Promise<string> {
    const message = await tx.outboxMessage.create({
      data: {
        template: notification.template,
        toEmail: input.recipient.email,
        // Decided now, not when it is sent: a customer who changes their preference between a
        // booking and the job that mails them should still get that booking's confirmation in
        // the language they booked in.
        locale: languageFor(input.recipient),
        payload: notification.payload,
        subjectKind: input.subject.kind,
        subjectId: input.subject.id,
      },
      select: { id: true },
    });

    return message.id;
  }
}
