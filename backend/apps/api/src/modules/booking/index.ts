/** Everything outside this module may use, and nothing else. */
export { BookingModule } from './booking.module.js';
export {
  CreateBookingCommand,
  type CreatedBooking,
  type NewBooking,
} from './application/commands/create-booking.command.js';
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
  AGE_GROUPS,
  countByAgeGroup,
  leadTravellerProblem,
  openingParty,
  partyProblem,
  type AgeGroup,
  type LeadTraveller,
  type PartyCount,
  type Traveller,
  type TravellerProblem,
} from './domain/travellers.js';
