/**
 * The feature's only public API: the route imports from here, never from a file inside.
 *
 * `api.ts` holds the one request that is the booking feature's own: the `POST` that makes the
 * booking (`TP-41`). Everything the earlier steps read comes from the programme's endpoints,
 * which `features/programmes` already asks.
 */
export { BookingPage } from './pages/booking-page';
export { PaymentReturnPage } from './pages/payment-return-page';
export {
  bookingMessage,
  createBooking,
  fetchPaymentStatus,
  paymentMessage,
  startPayment,
  type BookingProblem,
  type CreatedBooking,
  type PaymentStatus,
  type StartedPayment,
} from './api';
export {
  fetchWaitlistOffer,
  groupForOffer,
  offerMessageKey,
  offerTokenFor,
  type WaitlistOffer,
} from './offer';
export { lockedAndDefault } from './group';
export { openingGroup, seatsFor, type Group } from './group';
export { BOOKING_STEPS, type BookingStep } from './steps';
