/**
 * The human reference on a booking: `TP-EG11-3201`.
 *
 * It is on the invoice, in the confirmation email, and it is what somebody reads down the phone
 * to a guide. The shape is the prototype's and the seed's — `TP-` then four characters of the
 * programme slug, then four digits — and `TP-41` names it outright, so the shape is ported.
 *
 * **The number is not.** The prototype counts: `3200 + db.bookings.length`, incremented until
 * nothing else has it. That is a demo shortcut of the same family as the four `CLAUDE.md` already
 * lists, and it fails twice over in production — it tells anybody who books how many bookings
 * TourPass has ever taken, and two bookings made at the same moment both read the same length and
 * both propose the same reference. A random number leaks nothing and collides only by chance,
 * which the unique index turns into a retry rather than a wrong row.
 */

/** `TP-` + four characters + `-` + four digits. Anchored: it is used to check, not to find. */
export const BOOKING_REF = /^TP-[A-Z0-9]{1,4}-\d{4}$/;

const FIRST = 1000;
const LAST = 9999;

/**
 * The four characters that say which trip it is.
 *
 * Letters and digits only, so a slug with a hyphen in it cannot produce `TP-AB-C-1234` and break
 * every reader of the shape. `TRIP` when a slug has nothing usable in it at all, which is the
 * prototype's own fallback.
 */
export function refPrefixFor(slug: string): string {
  const usable = slug.toUpperCase().replace(/[^A-Z0-9]/g, '');

  return usable === '' ? 'TRIP' : usable.slice(0, 4);
}

/**
 * A reference for this programme.
 *
 * `random` is injectable so a test can ask for a known one; it returns a number in `[0, 1)`, as
 * `Math.random` does. Nothing here checks the database — uniqueness is the index's job, and the
 * caller retries. See `CreateBookingCommand`.
 */
export function bookingRefFor(slug: string, random: () => number = Math.random): string {
  const number = FIRST + Math.floor(random() * (LAST - FIRST + 1));

  return `TP-${refPrefixFor(slug)}-${String(number)}`;
}

/**
 * How many references exist per programme: **9,000**.
 *
 * Small, and deliberately so — the shape is what a person reads aloud, and `TP-EG11-3201` is
 * five characters shorter than anything safer. With the birthday problem that is a collision
 * every few throws once a programme is past a hundred bookings or so, which the retry absorbs
 * and which will eventually be worth widening to five digits. Written down so whoever hits it
 * knows it was a choice.
 */
export const REFS_PER_PROGRAMME = LAST - FIRST + 1;
