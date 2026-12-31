/**
 * Everything outside this module may use, and nothing else.
 *
 * The domain rule is exported beside the query because the admin's preview will need the same
 * answer about one programme, and a second copy of "may a visitor see this" is how a draft
 * reaches a public page.
 */
export { CatalogModule } from './catalog.module.js';
export {
  CreateProgrammeCommand,
  type CreatedProgramme,
  type NewProgramme,
} from './application/commands/create-programme.command.js';
export {
  UpdateProgrammeCommand,
  type ProgrammeEdits,
  type SavedProgramme,
} from './application/commands/update-programme.command.js';
// `UC-S06`: putting it on the website, now or at a time. One command for both, because they
// differ by one field and share the checklist, the version check, the revision and the audit row.
export {
  PublishProgrammeCommand,
  type PublishRequest,
  type PublishedProgramme,
} from './application/commands/publish-programme.command.js';
// `UC-S03`: the day-by-day plan, what the programme promises, and its photographs. Three
// commands and not one, so a failed upload cannot roll back a day somebody has just written.
export { SaveItineraryCommand, type SavedItinerary } from './application/commands/save-itinerary.command.js';
export { SavePoliciesCommand, type SavedPolicies } from './application/commands/save-policies.command.js';
export {
  MAX_PROGRAMME_PHOTOS,
  SetProgrammePhotosCommand,
  type PhotoEntry,
  type SavedPhotos,
} from './application/commands/set-programme-photos.command.js';
// The back office's own reads. They exist because the public ones filter drafts out by design,
// so the one person who must see a draft is the one person those cannot answer about (`TP-55`).
export {
  AdminProgrammeListQuery,
  AdminProgrammeQuery,
  type AdminProgramme,
  type AdminProgrammeDay,
  type AdminProgrammeListItem,
  type AdminProgrammePhoto,
} from './application/queries/admin-programme.query.js';
export {
  ProgrammeTypesQuery,
  type ProgrammeTypeOption,
} from './application/queries/programme-types.query.js';
export {
  ListProgrammesQuery,
  type ProgrammeFilters,
  type ProgrammeList,
  type ProgrammeListItem,
} from './application/queries/list-programmes.query.js';
export {
  GetProgrammeQuery,
  type ProgrammeDay,
  type ProgrammeDetail,
} from './application/queries/get-programme.query.js';
export { GetProgrammeReviewsQuery } from './application/queries/programme-reviews.query.js';
export { ListCitiesQuery, type CityListItem } from './application/queries/list-cities.query.js';
export { ListPlacesQuery, type PlaceListItem } from './application/queries/list-places.query.js';
export {
  ListProgrammeAddonsQuery,
  type ProgrammeAddon,
} from './application/queries/list-programme-addons.query.js';
// Re-exported so a portal gets the shape it will answer with from the module it calls, rather
// than reaching past the catalogue into the reviews module for a type.
export type { ProgrammeReview, ProgrammeReviews } from '../reviews/index.js';
export { bookingTermsOf, type BookingTerms, type RefundTier } from './domain/booking-terms.js';
// The address of the booking page, which both `booking` and `availability` mail a link to and
// neither of them may import from the other (`TP-459`).
export { bookLink } from './domain/book-link.js';
export {
  isSoldByNight,
  offerableNights,
  type AddonNight,
  type OfferableNight,
} from './domain/addon-nights.js';
export {
  EDITABLE_PROGRAMME_STATUSES,
  INITIAL_PROGRAMME_STATUS,
  PROGRAMME_MOVES,
  PROGRAMME_STATUSES,
  assertProgrammeEditable,
  assertProgrammeMove,
  canMoveProgramme,
  isEditableProgramme,
} from './domain/programme.js';
// The checklist, exported because `UC-J04`'s job asks the same question of the same programme
// before it publishes one, and a second copy would let the job publish what the screen refuses.
export {
  CHECKLIST_TABS,
  isReadyToPublish,
  missingForPublish,
  publishChecklist,
  type ChecklistItem,
  type ChecklistItemKey,
  type ChecklistTab,
  type PublishCandidate,
} from './domain/publish-checklist.js';
export {
  programmeSnapshot,
  type ProgrammeSnapshot,
  type SnapshotDay,
  type SnapshotPhoto,
  type SnapshotRows,
  type SnapshotText,
} from './domain/programme-snapshot.js';
export { SLUG, SLUG_MAX, SLUG_MIN, slugify, slugProblem } from './domain/slug.js';
export {
  DAY_LENGTH_UNITS,
  MAX_PLANNED_DAYS,
  START_TIME,
  dayProblem,
  normalizeLength,
  plannedDays,
  type DayEdits,
  type DayLengthUnit,
} from './domain/itinerary.js';
export {
  DEFAULT_POLICY,
  MAX_FREE_CANCELLATION_HOURS,
  MAX_POLICY_LIST,
  MAX_REFUND_TIERS,
  TRIP_LEVELS,
  TRIP_STYLES,
  policyOf,
  policyProblem,
  tidyPolicy,
  type FaqEntry,
  type Pickup,
  type ProgrammePolicy,
  type TripLevel,
  type TripStyle,
} from './domain/policies.js';
export {
  isVisibleToVisitors,
  // Exported so another module can ask the same question of the database without writing the
  // rule a second time: availability needs it to refuse an unpublished programme's departures.
  visibleToVisitorsWhere,
  type Publishable,
} from './domain/visibility.js';
export type { ProgrammeStatus } from './domain/programme.js';
