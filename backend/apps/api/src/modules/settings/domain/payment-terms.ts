import { fieldProblem, type FieldProblem } from '@tourpass/shared';

/**
 * What a booking asks for up front, when the rest falls due, and when we ask for it — resolved
 * from the programme's own values and the company's.
 *
 * ## Null means "the company's", not "unset"
 *
 * `UC-S05` criterion 3 reads *"given deposit percentage and balance days on the programme, then
 * they override the company defaults"*, and an override is only meaningful if there is something
 * to override. Until `TP-58` the three columns were `NOT NULL` with a column default, so every
 * programme carried its own copy of 20/14/3 and nothing could change them together: raising the
 * company deposit to 25 % would have meant editing every programme by hand, and a programme
 * created tomorrow would still have been created at 20.
 *
 * So the columns are nullable and a null is read as *the company's figure, whatever it is today*.
 * That is the prototype's own behaviour: `peXBlank` writes `depositPct: ''` and the form shows
 * the site figure as the placeholder (`pxDepositPh`, `design/tourpass-admin.html:17371`).
 *
 * Changing the company figure is safe for money already agreed, because `bookingTermsOf`
 * snapshots the resolved terms onto the booking at the moment it is made (`D7`) — so a deposit
 * that moves today never moves what somebody was quoted yesterday.
 */

export interface PaymentTerms {
  /** What share of the total confirms a booking, 0–100. */
  depositPct: number;
  /** How many days before departure the rest falls due. */
  balanceDueDays: number;
  /** How many days before *that* the traveller is reminded. */
  reminderDays: number;
}

/** The three as a programme row carries them: a number of its own, or null for the company's. */
export interface ProgrammePaymentTerms {
  depositPct: number | null;
  balanceDueDays: number | null;
  reminderDays: number | null;
}

/**
 * What the company falls back to when no `settings` row has been written.
 *
 * 14 days and not the prototype's 2: `pxPricing` defaults `balanceDays` to 2 while its own
 * settings and `tour-money.js` both say 14, and `D43` ruling 2 settled that the 2 is its bug.
 */
export const COMPANY_DEFAULT_TERMS: PaymentTerms = {
  depositPct: 20,
  balanceDueDays: 14,
  reminderDays: 3,
};

/** The programme's own figure where it has one, the company's where it has not. */
export function paymentTermsOf(
  programme: ProgrammePaymentTerms,
  company: PaymentTerms = COMPANY_DEFAULT_TERMS,
): PaymentTerms {
  return {
    depositPct: programme.depositPct ?? company.depositPct,
    balanceDueDays: programme.balanceDueDays ?? company.balanceDueDays,
    reminderDays: programme.reminderDays ?? company.reminderDays,
  };
}

/** The bounds each of the three is held to, on the programme and in the company settings alike. */
export const TERM_LIMITS = {
  depositPct: { min: 0, max: 100 },
  balanceDueDays: { min: 0, max: 365 },
  reminderDays: { min: 0, max: 365 },
} as const;

/**
 * Why a set of terms cannot be stored, or null.
 *
 * The reminder window is checked against the balance window **after** both are resolved, because
 * a programme that sets only the reminder is still describing a sequence: reminding somebody
 * before the balance window opens is a message about money that is not owed yet, and
 * `programme-basics.ts` has refused exactly that since `TP-55`.
 */
export function paymentTermsProblem(terms: PaymentTerms): { fields: FieldProblem[] } | null {
  for (const [field, bound] of Object.entries(TERM_LIMITS)) {
    const value = terms[field as keyof PaymentTerms];

    if (!Number.isInteger(value) || value < bound.min || value > bound.max) {
      return fieldProblem(
        field,
        'out_of_range',
        `Write a whole number between ${String(bound.min)} and ${String(bound.max)}.`,
      );
    }
  }

  if (terms.reminderDays > terms.balanceDueDays) {
    return fieldProblem(
      'reminderDays',
      'reminder_before_balance',
      'The reminder cannot go out before the balance falls due.',
    );
  }

  return null;
}
