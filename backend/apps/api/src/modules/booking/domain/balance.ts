/**
 * When to remind a customer that the rest of their trip is due, and which of the two reminders
 * to send — `UC-B14`'s second criterion, ported from `pxRemind` in `design/tp-store.js`.
 *
 * The prototype's rule, in its own order: skip a booking that is not live or owes nothing, stop
 * once the trip has started, then `due` from the due date onwards and `soon` from `reminderDays`
 * before it. One of each kind, ever.
 */
import type { BookingStatus } from './booking.js';

/** The two reminders, as `balance_reminder_kind` spells them. */
export type BalanceReminderKind = 'soon' | 'due';

/** As much of a booking as the decision needs. Dates are `YYYY-MM-DD`, in Cairo (`D12`). */
export interface RemindableBooking {
  status: BookingStatus;
  startDate: string;
  /** Null on a booking that owes nothing by a date — nothing to remind anybody of. */
  balanceDueOn: string | null;
  totalMinor: number;
  paidMinor: number;
}

/**
 * The smallest balance worth an email, in minor units.
 *
 * The prototype's own threshold: `pxRemind` skips a booking owing less than one dollar. One
 * whole unit of the currency, so it means the same in piastres as in cents. Chasing a customer
 * for the rounding on their deposit costs more goodwill than the money is worth.
 */
export const MIN_REMINDABLE_MINOR = 100;

/**
 * A booking has to be **confirmed** to be reminded, and that is narrower than the prototype.
 *
 * `pxRemind` skips only `cancelled` and `completed`, so a prototype booking that has paid
 * nothing at all is reminded of its whole price. Here a booking that has paid nothing is `held`
 * or `pending_payment`, its seats are on a timer, and `UC-J01` releases them within hours — long
 * before any balance date. Telling somebody the *rest* of their trip is due when they have not
 * paid the deposit, about seats that are about to go back, is the one reminder that could cost a
 * booking rather than save one.
 */
const REMINDABLE: BookingStatus = 'confirmed';

/**
 * What is still owed on a booking.
 *
 * It asks for the two figures rather than a whole `RemindableBooking`, because the answer does
 * not depend on anything else and the callers have a database row in hand, not a rule's input.
 */
export function outstandingMinor(booking: { totalMinor: number; paidMinor: number }): number {
  return Math.max(booking.totalMinor - booking.paidMinor, 0);
}

/**
 * Which reminder this booking is owed today, or `null` for none.
 *
 * `due` is checked before `soon` and covers *every* day from the due date onwards, so a balance
 * that is already late still produces one `due` reminder rather than none. Whether it has
 * already been sent is not asked here — `balance_reminders` has a unique key on
 * `[bookingId, kind]`, and the insert is what answers it. A query would be a second opinion that
 * two runs at once could both pass.
 */
export function balanceReminderDue(
  booking: RemindableBooking,
  reminderDays: number,
  today: string,
): BalanceReminderKind | null {
  if (booking.status !== REMINDABLE) return null;
  if (booking.balanceDueOn === null) return null;
  if (outstandingMinor(booking) < MIN_REMINDABLE_MINOR) return null;

  // The trip has started. Whatever is owed after that is a conversation, not an automated
  // email — `pxRemind`'s own `today > b.start` check.
  if (today > booking.startDate) return null;

  if (today >= booking.balanceDueOn) return 'due';

  return today >= daysBefore(booking.balanceDueOn, reminderDays) ? 'soon' : null;
}

/**
 * The day `days` before `date`, both `YYYY-MM-DD`.
 *
 * Done in UTC on purpose: both ends are already Cairo days, and a day count between two calendar
 * days has no time of day in it. Going through a local `Date` would shift the answer by one
 * whenever the machine is behind UTC.
 */
function daysBefore(date: string, days: number): string {
  const at = Date.parse(`${date}T00:00:00Z`) - days * 86_400_000;

  return new Date(at).toISOString().slice(0, 10);
}
