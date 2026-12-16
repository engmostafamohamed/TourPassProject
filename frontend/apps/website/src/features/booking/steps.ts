/**
 * The four steps of a booking, and the one that is built.
 *
 * The names are the prototype's own (`booking-strings.js`: `stepDate`, `stepWho`, `stepPay`,
 * `stepDone`), so the bar a visitor sees here is the bar the prototype shows. Only the first
 * is built — `TP-44` writes the traveller step, `TP-45` the deposit — and the rest are drawn
 * ahead so a visitor can see how far they are being asked to go before they begin.
 */

export const BOOKING_STEPS = ['Date', 'Traveller', 'Deposit', 'Confirmed'] as const;

export type BookingStep = (typeof BOOKING_STEPS)[number];
