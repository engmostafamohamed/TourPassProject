import { cairoDay } from '@tourpass/shared';

import { pctOf } from './money.js';

/**
 * What confirms a booking, and when the rest falls due.
 *
 * The percentages and the number of days come from the programme row; nothing here invents one.
 * A default inside this arithmetic is a number nobody can find later, and the prototype's own
 * bug was exactly that — a literal 2 that no setting could reach (D43 ruling 2).
 */

export interface AmountsDue {
  depositMinor: number;
  balanceMinor: number;
  /** The calendar day the balance is due, `2027-02-20`, or null without a departure date. */
  balanceDueOn: string | null;
  /**
   * True when the departure is nearer than the balance window, so the date above is today.
   *
   * Whether a booking made inside the window takes the whole amount at once, or a deposit and
   * then a balance on the same day, is `TP-8`'s to decide. What the quote must not do is print
   * a due date that has already gone by.
   */
  balanceDueNow: boolean;
}

export function amountsDue(
  totalMinor: number,
  depositPct: number,
  balanceDueDays: number,
  /** The departure day, `2027-03-06`. */
  startDate: string | null,
  now: Date = new Date(),
): AmountsDue {
  const deposit = pctOf(totalMinor, depositPct);
  const scheduled = startDate ? daysBefore(startDate, balanceDueDays) : null;
  // The day it is in Egypt, not in UTC: between midnight and 2 a.m. in Cairo those differ, and
  // a balance due today would be printed with yesterday's date.
  const today = cairoDay(now);
  const overdue = scheduled !== null && scheduled < today;

  return {
    depositMinor: deposit,
    // Subtracted rather than computed from the remaining percentage, so the two always meet the
    // total again however the deposit rounded.
    balanceMinor: totalMinor - deposit,
    balanceDueOn: overdue ? today : scheduled,
    balanceDueNow: overdue,
  };
}

/**
 * The calendar day a given number of days before a departure.
 *
 * Counted in UTC days, which is what a trip date is (D12): `2027-03-06` is the same day whether
 * it is read in Cairo or anywhere else, and subtracting days from an instant would move it for
 * somebody.
 */
export function daysBefore(startDate: string, days: number): string {
  const start = new Date(`${startDate}T00:00:00.000Z`);
  start.setUTCDate(start.getUTCDate() - Math.max(days, 0));
  return start.toISOString().slice(0, 10);
}
