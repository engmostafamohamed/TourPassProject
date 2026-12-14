/** The feature's only public API: the route imports from here, never from a file inside. */
export { ProgrammesPage } from './pages/programmes-page';
export { ProgrammePage } from './pages/programme-page';
export {
  fetchDepartures,
  fetchProgramme,
  fetchProgrammeReviews,
  fetchQuote,
  type Departures,
  type ProgrammeDetail,
  type ProgrammeQuote,
  type ProgrammeReview,
  type ProgrammeReviews,
  type QuoteRequest,
} from './api';
export { filtersFromParams, programmesHref, type ProgrammeFilters } from './filters';
