export { AvailabilityModule } from './availability.module.js';
export {
  ListDeparturesQuery,
  type DepartureOption,
  type Departures,
} from './application/queries/list-departures.query.js';
export {
  bookingClosesAt,
  isBookable,
  scheduledDates,
  startOfUtcDay,
  type Schedule,
} from './domain/schedule.js';
export { availabilityOf, seatsLeft, waitlistAvailable } from './domain/seat-capacity.js';
export {
  FALLBACK_MAX_PAX,
  dateHasRoomFor,
  groupLimitsOf,
  groupSizeProblem,
  largestGroupFor,
  type GroupLimits,
  type GroupSizeProblem,
} from './domain/group-size.js';
export { TakeSeatsCommand } from './application/commands/take-seats.command.js';
