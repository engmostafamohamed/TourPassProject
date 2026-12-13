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

export interface BookingTerms {
  /** Percentage of the total that confirms a booking. */
  depositPct: number;
  /** How many days before departure the rest is due. 0 means on the day. */
  balanceDueDays: number;
  /** Cancel free up to this many hours before departure. */
  freeCancellationHours: number;
}

/** What the programme row and its policy carry. Everything optional: most programmes set none. */
export interface ProgrammePolicySource {
  depositPct: number;
  balanceDueDays: number;
  policy: unknown;
}

export function bookingTermsOf(programme: ProgrammePolicySource): BookingTerms {
  const policy = (programme.policy ?? {}) as { freeH?: unknown };

  // `typeof` first, deliberately: `Number(null)` is 0, not NaN, so coercing would read an
  // unset policy as "no free cancellation at all" — the opposite of the default, and a
  // promise about money the company never made.
  const freeHours = typeof policy.freeH === 'number' ? policy.freeH : Number.NaN;

  return {
    depositPct: programme.depositPct,
    balanceDueDays: programme.balanceDueDays,
    freeCancellationHours:
      Number.isFinite(freeHours) && freeHours >= 0 ? freeHours : DEFAULT_FREE_CANCELLATION_HOURS,
  };
}
