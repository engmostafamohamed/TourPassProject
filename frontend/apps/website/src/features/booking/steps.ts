/**
 * The four steps of a booking.
 *
 * The keys name the prototype's own strings (`booking-strings.js`: `stepDate`, `stepWho`,
 * `stepPay`, `stepDone`), so the bar a visitor sees here is the bar the prototype shows — in
 * either language, since the prototype carries both.
 *
 * Message keys rather than words, because this file is imported by a client component and the
 * words have to come from whichever language the page is in.
 */

export const BOOKING_STEPS = ['stepDate', 'stepTraveller', 'stepDeposit', 'stepConfirmed'] as const;

export type BookingStep = (typeof BOOKING_STEPS)[number];
