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
  SCHEDULE_MODES,
  bookingClosesAt,
  isBlocked,
  isBookable,
  scheduleFrom,
  scheduledDates,
  startOfUtcDay,
  type Blackout,
  type Schedule,
  type ScheduleMode,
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
export {
  JoinWaitlistCommand,
  type WaitlistJoined,
  type WaitlistRequest,
} from './application/commands/join-waitlist.command.js';
export {
  WAITLIST_STATUSES,
  alreadyWaiting,
  waitlistJoinProblem,
  type WaitlistProblem,
  type WaitlistStatus,
} from './domain/waitlist.js';
export { ClaimWaitlistOfferCommand } from './application/commands/claim-waitlist-offer.command.js';
export { FindWaitlistOfferQuery, type WaitlistOffer } from './application/queries/waitlist-offer.query.js';
export {
  OFFER_HOURS,
  offerExpiresAt,
  planOffers,
  type OfferPlan,
  type PlannedOffer,
  type WaitingEntry,
} from './domain/waitlist-offer.js';
export {
  AdminDeparturesQuery,
  type AdminDeparture,
  type AdminDepartures,
  type GuideOption,
} from './application/queries/admin-departures.query.js';
export {
  DepartureWaitlistQuery,
  type DepartureWaitlist,
  type WaitlistRow,
} from './application/queries/departure-waitlist.query.js';
export { SaveScheduleCommand, type SavedSchedule } from './application/commands/save-schedule.command.js';
export { SetDepartureCommand, type SavedDeparture } from './application/commands/set-departure.command.js';
export { AddDepartureCommand, type AddedDeparture } from './application/commands/add-departure.command.js';
export { RemoveWaitlistEntryCommand } from './application/commands/remove-waitlist-entry.command.js';
export {
  DEPARTURE_STATUSES,
  MAX_SEATS_PER_DEPARTURE,
  departureFieldProblem,
  departureMessage,
  departureProblem,
  type DepartureEdits,
  type DepartureProblem,
  type DepartureStatus,
} from './domain/departure-edit.js';
export {
  MAX_BLACKOUTS,
  MAX_CUTOFF_HOURS,
  MAX_GROUP_SIZE,
  MAX_HORIZON_DAYS,
  scheduleFieldProblem,
  scheduleProblem,
  tidySchedule,
  type BlackoutEdits,
  type ScheduleEdits,
  type ScheduleFault,
  type ScheduleProblem,
} from './domain/schedule-edit.js';
