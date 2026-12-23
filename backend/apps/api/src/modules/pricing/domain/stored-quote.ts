/**
 * What a stored quote promises, and for how long (`D31 §1`, `TP-369`).
 *
 * `D7` stops the browser from sending a total. On its own that stops tampering and nothing else:
 * a deal can end, a season boundary can be crossed and a departure's own price can be edited
 * between the price a visitor read and the moment they pay. Without a stored quote the booking
 * endpoint has no way to know what they were shown, so it prices today and calls that agreed.
 *
 * So a quote is written down, the booking carries its id, and the price is computed again and
 * **compared**. A difference is returned for the visitor to accept — never charged.
 */

/**
 * How long a quote stands.
 *
 * Thirty minutes, and the number is a judgement rather than a ported rule — the prototype has no
 * stored quote at all. It is read from both ends: long enough that somebody filling in the last
 * step of a four-step form, finding their passport, or being interrupted by a phone call comes
 * back to the price they left; short enough that a deal which ended at midnight is not still
 * being sold at nine in the morning.
 *
 * It is a constant and not a setting. Nobody has asked for it to vary, and an expiry that differs
 * per programme is an expiry somebody has to reason about per programme.
 */
export const QUOTE_TTL_MINUTES = 30;

/** When a quote made now stops standing. */
export function quoteExpiresAt(now: Date): Date {
  return new Date(now.getTime() + QUOTE_TTL_MINUTES * 60_000);
}

/**
 * Whether a quote has run out.
 *
 * Exactly at the expiry it is **gone**, not valid: the boundary belongs to the stale side, because
 * the cost of being generous is charging a price that has changed.
 */
export function hasExpired(expiresAt: Date, now: Date): boolean {
  return now.getTime() >= expiresAt.getTime();
}

/** The part of a booking a quote is a price for. Nothing here is about who is travelling. */
export interface QuotedRequest {
  /** The departure day, `2027-03-06`, or null for a programme with no stored dates. */
  date: string | null;
  adults: number;
  children: number;
  infants: number;
  singleRooms: number;
  /** Extras, as codes with a quantity. Order does not matter; a code appearing twice does. */
  addons: { code: string; qty?: number }[];
  /**
   * The voucher code the price was agreed with, already normalised, or null (`UC-B06`).
   *
   * It is part of the request and not of the price on purpose: a quote taken with a code and a
   * booking made without it are **two different asks**, and comparing only the totals would let a
   * visitor agree to the discounted price and then book without the code -- which prices higher,
   * so they would be told the price had changed rather than that they had dropped their voucher.
   */
  voucher: string | null;
}

/**
 * Which field of the booking asks for something other than what was quoted.
 *
 * `keyof QuotedRequest` rather than a hand-written list, so it is **the body's own spelling** and
 * cannot drift from it. That matters now the answer travels as a `FieldProblem.path` (`D51`): a
 * form looks the control up by this, and the old hand-written `'single_rooms'` matched no field
 * on any request this API accepts.
 */
export type QuotedRequestMismatch = keyof QuotedRequest;

/**
 * Whether a booking asks for the same thing the quote was a price for.
 *
 * **This is what makes the price comparison mean anything.** Without it, a visitor who changed
 * their party after quoting would be told "the price has changed" — which is true and useless,
 * because what changed is the booking. The two failures want different words, so they are two
 * checks: this one says *you are asking for something else*, and the total comparison says *the
 * price of what you asked for has moved*.
 *
 * Returns the first field that differs, or null. First and not all of them, because a client that
 * disagrees about one field is a client that is sending the wrong body, and listing six is no
 * more actionable than naming one.
 */
export function quotedRequestMismatch(
  quoted: QuotedRequest,
  asked: QuotedRequest,
): QuotedRequestMismatch | null {
  if ((quoted.date ?? null) !== (asked.date ?? null)) return 'date';
  if (quoted.adults !== asked.adults) return 'adults';
  if (quoted.children !== asked.children) return 'children';
  if (quoted.infants !== asked.infants) return 'infants';
  if (quoted.singleRooms !== asked.singleRooms) return 'singleRooms';
  if (!sameAddons(quoted.addons, asked.addons)) return 'addons';
  // Both sides are normalised by the DTO that accepted them (`normaliseVoucherCode`), so this is
  // a plain comparison and `tp-welcome10` never differs from `TP-WELCOME10`.
  if ((quoted.voucher ?? null) !== (asked.voucher ?? null)) return 'voucher';

  return null;
}

/**
 * The same extras in the same quantities, whatever order they arrive in.
 *
 * A quantity of 1 and a missing quantity are the same ask — `addons=balloon` and `addons=balloon:1`
 * price identically, so refusing one against the other would reject a booking over a spelling.
 */
function sameAddons(
  quoted: readonly { code: string; qty?: number }[],
  asked: readonly { code: string; qty?: number }[],
): boolean {
  if (quoted.length !== asked.length) return false;

  const count = (picks: readonly { code: string; qty?: number }[]): Map<string, number> => {
    const counted = new Map<string, number>();
    for (const pick of picks) counted.set(pick.code, (counted.get(pick.code) ?? 0) + (pick.qty ?? 1));
    return counted;
  };

  const left = count(quoted);
  const right = count(asked);
  if (left.size !== right.size) return false;

  for (const [code, qty] of left) if (right.get(code) !== qty) return false;

  return true;
}
