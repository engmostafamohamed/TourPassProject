import { render as renderToHtml, toPlainText } from '@react-email/render';
import type { Language } from '@tourpass/shared';

import type { OutboxTemplateKey } from '../../domain/template-key.js';
import { balanceDue } from './balance-due.js';
import { bookingConfirmed } from './booking-confirmed.js';
import { enquiryReceived } from './enquiry-received.js';
import { holdExpired } from './hold-expired.js';
import { passwordResetCode } from './password-reset-code.js';
import { paymentReceipt } from './payment-receipt.js';
import { seatAvailable } from './seat-available.js';
import { signInLink } from './sign-in-link.js';
import { staffInvite } from './staff-invite.js';
import { staffLocked } from './staff-locked.js';
import type { EmailTemplate } from './template.js';

/**
 * Every template, by the key the outbox row stores.
 *
 * The spec asserts this covers each key exactly once, so a tenth template added to
 * `notifications.prisma` with nothing to render it fails a test rather than throwing at three in
 * the morning when the job reaches its row.
 */
export const EMAIL_TEMPLATES: Record<OutboxTemplateKey, EmailTemplate> = {
  booking_confirmed: bookingConfirmed,
  payment_receipt: paymentReceipt,
  balance_due: balanceDue,
  sign_in_link: signInLink,
  password_reset_code: passwordResetCode,
  seat_available: seatAvailable,
  hold_expired: holdExpired,
  staff_locked: staffLocked,
  staff_invite: staffInvite,
  enquiry_received: enquiryReceived,
};

export interface RenderedEmail {
  subject: string;
  html: string;
  /** The same message as text, for a reader whose client will not show HTML. */
  text: string;
}

/**
 * Turn an outbox row into the three strings a mail client needs.
 *
 * The text part is derived from the HTML rather than written twice: two copies of one message is
 * one copy and one bug, and a plain-text version somebody forgot to update is worse than none.
 */
export async function renderEmail(
  template: OutboxTemplateKey,
  payload: unknown,
  language: Language,
): Promise<RenderedEmail> {
  const { subject, element } = EMAIL_TEMPLATES[template].render(payload, language);
  const html = await renderToHtml(element);

  return { subject, html, text: toPlainText(html) };
}

export type { EmailTemplate, Say } from './template.js';
export type { BalanceDuePayload } from './balance-due.js';
export type { BookingConfirmedPayload } from './booking-confirmed.js';
export type { EnquiryReceivedPayload } from './enquiry-received.js';
export type { HoldExpiredPayload } from './hold-expired.js';
export type { PasswordResetCodePayload } from './password-reset-code.js';
export type { PaymentReceiptPayload } from './payment-receipt.js';
export type { SeatAvailablePayload } from './seat-available.js';
export type { SignInLinkPayload } from './sign-in-link.js';
export type { StaffInvitePayload } from './staff-invite.js';
export type { StaffLockedPayload } from './staff-locked.js';
