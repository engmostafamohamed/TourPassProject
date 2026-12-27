/** Everything outside this module may use, and nothing else. */
export { BookingModule } from './booking.module.js';
export {
  CreateBookingCommand,
  type CreatedBooking,
  type NewBooking,
} from './application/commands/create-booking.command.js';
export {
  CancelBookingCommand,
  type CancelBooking,
  type CancelledBooking,
  type CancelledBy,
} from './application/commands/cancel-booking.command.js';
export { ExpireHoldCommand, type HoldOutcome } from './application/commands/expire-hold.command.js';
export {
  SendPaymentEmailCommand,
  type PaymentApplied,
} from './application/commands/send-payment-email.command.js';
export {
  CancellationPreviewQuery,
  cancellationTermsOf,
  type CancellationPreview,
} from './application/queries/cancellation-preview.query.js';
export { FindLapsedHoldsQuery, type LapsedHold } from './application/queries/find-lapsed-holds.query.js';
export {
  GetMyTripQuery,
  type MyTrip,
  type MyTripAddon,
  type MyTripTraveller,
} from './application/queries/get-my-trip.query.js';
export {
  balanceReminderDue,
  MIN_REMINDABLE_MINOR,
  outstandingMinor,
  type BalanceReminderKind,
  type RemindableBooking,
} from './domain/balance.js';
export {
  HOLDABLE_STATUSES,
  canHoldLapse,
  isHoldExpired,
  seatsHeldBy,
  type HeldBooking,
  type HoldableStatus,
} from './domain/hold.js';
export {
  BOOKING_STATUSES,
  BOOKING_TRANSITIONS,
  assertBookingMove,
  canMoveBooking,
  isFinalBookingStatus,
  type BookingStatus,
} from './domain/booking.js';
export { BOOKING_REF, bookingRefFor, refPrefixFor } from './domain/booking-ref.js';
export {
  CANCELLABLE_STATUSES,
  REFUND_REASONS,
  cancellationProblem,
  refundOnCancellation,
  type CancellableBooking,
  type CancellationProblem,
  type CancellationTerms,
  type RefundDecision,
  type RefundReason,
} from './domain/cancellation-policy.js';
export {
  AGE_GROUPS,
  countByAgeGroup,
  leadTravellerProblem,
  openingParty,
  partyProblem,
  travellerFieldProblem,
  seatsFor,
  type AgeGroup,
  type LeadTraveller,
  type PartyCount,
  type Traveller,
  type TravellerProblem,
} from './domain/travellers.js';
