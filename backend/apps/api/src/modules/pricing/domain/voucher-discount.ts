import type { VoucherKind } from '../../promotions/index.js';
import { pctOf } from './money.js';

/**
 * What a voucher takes off a trip.
 *
 * **The arithmetic is here and the validity is in `promotions`**, the division `rules/deal.ts`
 * already describes: promotions says what the voucher is and whether this booking may use it,
 * pricing turns it into an amount. Rounding lives in `money.ts` and must not be copied into a
 * second module to save an import.
 *
 * **A percentage is of the trip, never of the extras** (`D52`). The prototype never applies a
 * percentage voucher at all -- its booking page handles only the free-add-on kind -- so there was
 * no rule to port and this is the founder's ruling, taken to match the deal: `TP-43` read
 * `total = unit * pax + addons - credit` out of `tp-store.js`, so every discount lands on the trip
 * and a traveller's hotel room is never discounted. A fixed amount is capped at the trip for the
 * same reason, so the two kinds answer the same question about the same money.
 */
export interface VoucherOffer {
  code: string;
  kind: VoucherKind;
  /** A percentage for `percent`, minor units for `fixed`. */
  value: number;
}

/**
 * The amount to take off, in minor units: never negative, and never more than the trip.
 *
 * `tripMinor` is the quote's own total before any extra -- the seats and the rooms. Capping there
 * is what keeps the booking's total at or above what the extras cost, so a generous code can make
 * a trip free and can never make TourPass owe somebody money.
 */
export function voucherDiscountMinor(offer: VoucherOffer, tripMinor: number): number {
  const trip = Math.max(tripMinor, 0);
  const off = offer.kind === 'percent' ? pctOf(trip, offer.value) : offer.value;

  return Math.min(Math.max(off, 0), trip);
}
