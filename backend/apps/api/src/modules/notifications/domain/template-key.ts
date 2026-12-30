/**
 * Which message this is (`TP-103`'s six, `TP-425`'s seventh, `TP-54`'s eighth, `TP-72`'s ninth and `TP-40`'s tenth).
 *
 * Hand-declared rather than imported from the generated Prisma enum, the same convention as
 * `booking.ts` and `waitlist.ts`: a domain file that imports the database's vocabulary cannot be
 * read without the database, and the spec beside it asserts the two lists are equal — so a
 * seventh template added to `notifications.prisma` with nothing to render it fails a test.
 */
export const OUTBOX_TEMPLATES = [
  'booking_confirmed',
  'payment_receipt',
  'balance_due',
  'sign_in_link',
  'password_reset_code',
  'seat_available',
  'hold_expired',
  'staff_locked',
  'staff_invite',
  'enquiry_received',
] as const;

export type OutboxTemplateKey = (typeof OUTBOX_TEMPLATES)[number];

/** What a message can be about, so the admin can show it beside the thing it concerns. */
export const OUTBOX_SUBJECT_KINDS = ['booking', 'customer', 'waitlist_entry', 'staff', 'enquiry'] as const;

export type OutboxSubjectKind = (typeof OUTBOX_SUBJECT_KINDS)[number];

export const OUTBOX_STATUSES = ['pending', 'sent', 'failed', 'bounced'] as const;

export type OutboxStatus = (typeof OUTBOX_STATUSES)[number];
