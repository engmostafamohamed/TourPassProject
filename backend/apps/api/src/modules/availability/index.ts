export { AvailabilityModule } from './availability.module.js';
export {
  ListDeparturesQuery,
  type DepartureOption,
  type Departures,
} from './application/queries/list-departures.query.js';
export {
  DEFAULT_SEATS_PER_DEPARTURE,
  MIN_HORIZON_DAYS,
  SCHEDULE_DEFAULTS,
  bookingClosesAt,
  isBlocked,
  isBookable,
  scheduleFrom,
  scheduledDates,
  startOfUtcDay,
  type Blackout,
  type Schedule,
  type ScheduleRow,
} from './domain/schedule.js';
export { availabilityOf, seatsLeft, waitlistAvailable } from './domain/seat-capacity.js';
export {
  FALLBACK_MAX_PAX,
  dateHasRoomFor,
  groupLimitsOf,
  groupFieldProblem,
  groupSizeProblem,
  largestGroupFor,
  type GroupLimits,
  type GroupSizeProblem,
} from './domain/group-size.js';
export { TakeSeatsCommand } from './application/commands/take-seats.command.js';
export {
  GenerateDeparturesCommand,
  type DeparturesGenerated,
} from './application/commands/generate-departures.command.js';
