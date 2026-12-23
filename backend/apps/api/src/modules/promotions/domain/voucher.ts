/**
 * Whether a voucher code may be used, and what it offers.
 *
 * A deal and a voucher are both discounts and they are not the same instrument: a deal takes a
 * percentage off a programme for everybody who looks at it, and a voucher takes something off one
 * booking for the person who holds the code. So a deal is asked "are you running?" and a voucher
 * is asked "may *this* booking use you?", which needs the booking's programme and today's date.
 *
 * **The money is not here.** `promotions` says what a voucher is and whether it may be used;
 * `pricing` turns that into an amount, the same division `rules/deal.ts` already describes --
 * promotions answers `offPct` and pricing applies it. Rounding lives in `pricing/domain/money.ts`
 * and a second copy of it here is the fault this repository has recorded five times.
 */

/** The kinds `v1.0.0` sells. The prototype's third, a free add-on, is not one (`D52`). */
export const VOUCHER_KINDS = ['percent', 'fixed'] as const;

export type VoucherKind = (typeof VOUCHER_KINDS)[number];

export const VOUCHER_SCOPES = ['all', 'programme', 'customer'] as const;

export type VoucherScope = (typeof VOUCHER_SCOPES)[number];

/** A voucher as the database holds it. */
export interface VoucherRow {
  code: string;
  kind: VoucherKind;
  /** A percentage for `percent`, minor units for `fixed`. */
  value: number;
  scope: VoucherScope;
  /** The programme a `programme`-scoped voucher is for (`TP-46`). */
  programmeId: string | null;
  /**
   * The last day it works, `2026-12-31`, or null for a voucher with no end.
   *
   * **Inclusive**, which is the prototype's own rule: `parseIso(v.expires) + DAY > t` keeps a
   * voucher alive all through the day it names. Telling somebody their code died at midnight on
   * the morning of the date printed on it is a complaint nobody can argue with.
   */
  expiresOn: string | null;
  /** How many bookings may use it, or null for no limit. */
  usageLimit: number | null;
  usedCount: number;
  active: boolean;
}

/**
 * Why a code cannot be used. `UC-B06`'s second criterion asks for a clear error, so each of these
 * is a reason a person can act on -- or be told plainly that they cannot.
 */
export const VOUCHER_PROBLEMS = [
  'inactive',
  'expired',
  'used_up',
  'wrong_programme',
  'scope_not_supported',
] as const;

export type VoucherProblem = (typeof VOUCHER_PROBLEMS)[number];

export interface VoucherAsked {
  /** Today in Cairo, `2026-12-23` (`D12`). */
  today: string;
  /** The programme the booking is for. */
  programmeId: string;
}

/**
 * Why this booking may not use this voucher, or null when it may.
 *
 * **The order is the rule, and it is the order of how final each reason is.** A code that is
 * switched off, out of date or used up is dead for everybody, and saying "this one is for the
 * Nile cruise" to the holder of a dead code sends them to book the cruise and be refused a second
 * time. Scope is last because it is the only reason the holder can do something about, so it must
 * not be reported until the code is known to be alive -- the same ordering argument `TP-369` makes
 * for checking a stored quote's expiry before what it was priced for.
 */
export function voucherProblem(voucher: VoucherRow, asked: VoucherAsked): VoucherProblem | null {
  if (!voucher.active) return 'inactive';
  if (voucher.expiresOn !== null && asked.today > voucher.expiresOn) return 'expired';
  if (voucher.usageLimit !== null && voucher.usedCount >= voucher.usageLimit) return 'used_up';

  // `customer` has been in the database's enum since `TP-88` and no column has ever said *which*
  // customer, so a voucher scoped that way cannot be checked. Refused rather than honoured: a
  // scope nothing can evaluate must not become "applies to everybody", which is how a voucher
  // meant for one person ends up discounting the whole catalogue (`D52`).
  if (voucher.scope === 'customer') return 'scope_not_supported';

  if (voucher.scope === 'programme') {
    // A `programme` scope with no programme is the same unevaluable configuration, reached the
    // other way. The seed cannot produce it and an admin screen will be able to.
    if (voucher.programmeId === null) return 'scope_not_supported';
    if (voucher.programmeId !== asked.programmeId) return 'wrong_programme';
  }

  return null;
}
