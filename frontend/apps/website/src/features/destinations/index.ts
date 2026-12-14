/** The feature's only public API: a route or another feature imports from here, never inside. */
export { fetchCities, fetchPlaces } from './api';
export type { City, Place } from './api';
