import { fieldProblem, type FieldProblem } from '@tourpass/shared';

/**
 * A programme's deal as the admin form holds it — `UC-S05` criterion 2.
 *
 * `liveDeal` in `deal.ts` answers *is it running and what does it take off*; this is the other
 * side of the same row, *what a planner may set*. The four fields are the criterion's own:
 * the percentage, when it ends, whether the countdown rolls, and how many seats are sold at it.
 *
 * ## `seatsSold` is not among them, on purpose
 *
 * It counts real bookings taken at the discount, so the form never writes it and the save
 * **upserts the existing row rather than replacing it**. A replace would set the count back to 0
 * and re-open a deal that had sold out — the opposite of what `liveDeal` was given a seat check
 * for, and a promise ("6 seats left at this price") broken by the act of editing the sentence.
 */

export interface DealEdits {
  /**
   * What comes off, as a percentage. **0 switches the deal off**, which is what the prototype's
   * own `off` of 0 means and what `liveDeal` already reads as no deal.
   */
  offPct: number;
  /** When the price goes back up, as an instant, or null for a deal with no end. */
  endsAt: Date | null;
  /**
   * Whether the countdown restarts instead of running out.
   *
   * A rolling deal publishes **no** end time to a visitor (`deal.ts`): a clock that never reaches
   * zero is a lie about scarcity and in several places an unlawful one. The planner still sees
   * the time they set, because they have to be able to read back what they chose.
   */
  rolling: boolean;
  /** How many seats may be sold at this price, or null for no limit. */
  seatLimit: number | null;
  /** Whether it is switched on at all. */
  active: boolean;
}

export const MAX_OFF_PCT = 90;
export const MAX_SEAT_LIMIT = 10_000;

/** No deal: what a programme with no row reads as, and what the form opens on. */
export const NO_DEAL_EDITS: DealEdits = {
  offPct: 0,
  endsAt: null,
  rolling: false,
  seatLimit: null,
  active: false,
};

/**
 * Why a deal cannot be stored, or null.
 *
 * Nothing is checked while it is switched off: a planner turning last summer's deal off should
 * not have to repair its end date before they can.
 */
export function dealEditsProblem(
  edits: DealEdits,
  now: Date = new Date(),
): { fields: FieldProblem[] } | null {
  if (!edits.active) return null;

  if (!Number.isInteger(edits.offPct * 10) || edits.offPct <= 0 || edits.offPct > MAX_OFF_PCT) {
    return fieldProblem(
      'offPct',
      'out_of_range',
      `A deal takes off between 0.1 and ${String(MAX_OFF_PCT)} per cent. Switch it off to stop it.`,
    );
  }

  // A fixed deal that has already ended is switched on and dead: `liveDeal` would answer "no
  // deal" and the planner would be looking at a form that says otherwise. A rolling one is
  // exempt, because its stored time is a duration rather than a deadline.
  if (!edits.rolling && edits.endsAt !== null && edits.endsAt.getTime() <= now.getTime()) {
    return fieldProblem(
      'endsAt',
      'already_past',
      'That time has gone by. Choose a later one, or switch the deal off.',
    );
  }

  if (
    edits.seatLimit !== null &&
    !(Number.isInteger(edits.seatLimit) && edits.seatLimit > 0 && edits.seatLimit <= MAX_SEAT_LIMIT)
  ) {
    return fieldProblem(
      'seatLimit',
      'out_of_range',
      'Leave the seat limit empty for no limit, or give a whole number above 0.',
    );
  }

  return null;
}

/** The stored row as the form holds it, or `NO_DEAL_EDITS` for a programme that has no deal. */
export function dealEditsOf(
  row: {
    offPct: unknown;
    endsAt: Date | null;
    rolling: boolean;
    seatLimit: number | null;
    active: boolean;
  } | null,
): DealEdits {
  if (!row) return { ...NO_DEAL_EDITS };

  // `off_pct` is a `Decimal(5,2)`, which the driver adapter delivers as a string.
  return {
    offPct: Number(row.offPct),
    endsAt: row.endsAt,
    rolling: row.rolling,
    seatLimit: row.seatLimit,
    active: row.active,
  };
}
