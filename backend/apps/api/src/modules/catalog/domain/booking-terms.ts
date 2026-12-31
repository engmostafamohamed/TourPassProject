import {
  COMPANY_DEFAULT_TERMS,
  paymentTermsOf,
  type PaymentTerms,
  type ProgrammePaymentTerms,
} from '../../settings/index.js';

/**
 * The money and cancellation terms a visitor is shown before booking.
 *
 * They are read off the programme, with the prototype's own defaults where a programme does
 * not set them. The defaults live here rather than in a page, because the website, the client
 * dashboard and the confirmation email all have to say the same number — and because a number
 * typed into a template is a number nobody can change from the admin later.
 */

/** `progx.policy()` in the prototype falls back to 24 hours when a programme sets none. */
const DEFAULT_FREE_CANCELLATION_HOURS = 24;

/**
 * One step of the published cancellation policy: at least `days` before departure gives `pct` back.
 *
 * Declared here because this is where it is read off the programme, and the shape travels two
 * ways from here — onto the website's programme page, which renders the site's own
 * *"{d}+ days before: {p}% back"* line, and into each booking's `policySnapshot`, where
 * `booking/domain/cancellation-policy.ts` applies it.
 */
export type RefundTier = {
  days: number;
  pct: number;
};

/**
 * A type alias rather than an interface, and it has to be one.
 *
 * This whole object is written into `bookings.policy_snapshot`, and Prisma's `InputJsonValue`
 * wants an implicit index signature — which TypeScript gives a type alias and withholds from an
 * interface, because an interface can be augmented later and so has no closed set of keys.
 * Tidying either of these back into an `interface` fails the build in `create-booking.command.ts`.
 */
export type BookingTerms = {
  /** Percentage of the total that confirms a booking. */
  depositPct: number;
  /** How many days before departure the rest is due. 0 means on the day. */
  balanceDueDays: number;
  /** Cancel free up to this many hours before departure. 0 means no free window (`D59`). */
  freeCancellationHours: number;
  /**
   * What comes back outside the free window: at least `days` before departure gives `pct` back.
   *
   * Empty on every programme the prototype ships, and the reason is in `cancellation-policy.ts`:
   * the two published rules are alternatives, so a generous free window leaves the tiers unused.
   * Carried anyway, because it is snapshotted onto each booking and a tier set after a booking
   * was taken must not change what that booking agreed to (`D7`).
   */
  refundTiers: RefundTier[];
};

/** What the programme row and its policy carry. Everything optional: most programmes set none. */
export interface ProgrammePolicySource extends Pick<ProgrammePaymentTerms, 'depositPct' | 'balanceDueDays'> {
  policy: unknown;
}

/**
 * The terms a booking is made on, snapshotted so later edits cannot change what was agreed (`D7`).
 *
 * `company` is what `settings` says today, and it is only reached for where the programme has set
 * nothing of its own (`D72`). The snapshot stores the **resolved** figures, so raising the company
 * deposit tomorrow leaves every booking already taken exactly where it was — which is what makes
 * a company-wide change safe to make at all.
 */
export function bookingTermsOf(
  programme: ProgrammePolicySource,
  company: PaymentTerms = COMPANY_DEFAULT_TERMS,
): BookingTerms {
  // Through the one resolver, with the reminder window passed as null and its answer
  // discarded: when a reminder goes out is an operating preference read live each night, not a
  // term of the agreement, so it is deliberately not snapshotted (`D53`, `send-balance-reminders`).
  const terms = paymentTermsOf({ ...programme, reminderDays: null }, company);
  const policy = (programme.policy ?? {}) as { freeH?: unknown; rules?: unknown };

  // `typeof` first, deliberately: `Number(null)` is 0, not NaN, so coercing would read an
  // unset policy as "no free cancellation at all" — the opposite of the default, and a
  // promise about money the company never made.
  const freeHours = typeof policy.freeH === 'number' ? policy.freeH : Number.NaN;

  return {
    depositPct: terms.depositPct,
    balanceDueDays: terms.balanceDueDays,
    freeCancellationHours:
      Number.isFinite(freeHours) && freeHours >= 0 ? freeHours : DEFAULT_FREE_CANCELLATION_HOURS,
    refundTiers: refundTiersOf(policy.rules),
  };
}

/**
 * The tiers a programme publishes, with anything unusable dropped.
 *
 * The column is `jsonb` with no shape behind it, so each entry is checked rather than trusted —
 * the fault this repository has recorded four times is a *type* that promised the data was there
 * (`TP-33`'s empty city names, `TP-440`'s dropped place fields, `TP-43`'s add-on extras,
 * `TP-46`'s voucher dates). The admin already enforces these bounds on the way in
 * (`days >= 0`, `0 <= pct <= 100`); this is the reading end saying the same thing, because a row
 * can also arrive from a migration or by hand.
 *
 * **Sorted highest-threshold-first**, which is how the site lists them and how a reader expects
 * them. The rule itself does not depend on the order — it compares every tier — so this is for
 * whoever reads the snapshot, not for the arithmetic.
 */
function refundTiersOf(rules: unknown): RefundTier[] {
  if (!Array.isArray(rules)) return [];

  return rules
    .filter(
      (rule): rule is RefundTier =>
        typeof rule === 'object' &&
        rule !== null &&
        typeof (rule as RefundTier).days === 'number' &&
        typeof (rule as RefundTier).pct === 'number' &&
        (rule as RefundTier).days >= 0 &&
        (rule as RefundTier).pct >= 0 &&
        (rule as RefundTier).pct <= 100,
    )
    .map((rule) => ({ days: rule.days, pct: rule.pct }))
    .sort((a, b) => b.days - a.days);
}
