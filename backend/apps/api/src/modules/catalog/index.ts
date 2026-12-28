/**
 * Everything outside this module may use, and nothing else.
 *
 * The domain rule is exported beside the query because the admin's preview will need the same
 * answer about one programme, and a second copy of "may a visitor see this" is how a draft
 * reaches a public page.
 */
export { CatalogModule } from './catalog.module.js';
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
  isVisibleToVisitors,
  // Exported so another module can ask the same question of the database without writing the
  // rule a second time: availability needs it to refuse an unpublished programme's departures.
  visibleToVisitorsWhere,
  type ProgrammeStatus,
  type Publishable,
} from './domain/visibility.js';
