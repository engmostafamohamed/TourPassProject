/** The feature's only public API: the route imports from here, never from a file inside. */
export { ProgrammesPage } from './pages/programmes-page';
// The home page shows the featured few, and a card drawn twice is a card that
// disagrees with itself the first time either copy changes.
export { ProgrammeCard } from './components/programme-card';
export { ProgrammePage } from './pages/programme-page';
export {
  fetchDepartures,
  fetchProgramme,
  fetchProgrammes,
  fetchProgrammeNames,
  fetchProgrammeAddons,
  fetchProgrammeReviews,
  fetchQuote,
  type DepartureOption,
  type Departures,
  type GroupProblem,
  type ProgrammeDetail,
  type ProgrammeListItem,
  type ProgrammeNamed,
  type ProgrammeAddon,
  type ProgrammeQuote,
  type ProgrammeReview,
  type QuotedVoucher,
  type ProgrammeReviews,
  type QuoteRequest,
} from './api';
export { filtersFromParams, programmesHref, type ProgrammeFilters } from './filters';
// The booking summary counts the same party the price panel does (`TP-39`).
export { partyParts, partyText, type Party } from './travellers-text';
