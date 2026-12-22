/**
 * What the website asks about cities and places.
 *
 * Two of the endpoints the contract documents at `/api/docs/website`: `GET /cities` and
 * `GET /places`. The home page reads both; the destinations page (`UC-W15`) will read the same
 * two, which is why they live here and not beside the page that happened to need them first.
 */

import type { Photo } from '../../core/media';
import { getJson } from '../../core/lib/api';

/** One city, as `GET /cities` returns it. Mirrors the API's own shape. */
export interface City {
  slug: string;
  name: { en: string; ar: string };
  programmeCount: number;
  /** Null for the three cities the prototype names a file for and never bundled. */
  photo: Photo | null;
}

/** One sight, as `GET /places` returns it. */
export interface Place {
  slug: string;
  name: { en: string; ar: string };
  kicker: { en: string; ar: string } | null;
  body: { en: string; ar: string } | null;
  /** When the gate is open, as written. */
  openingHours: string | null;
  /** How long to allow for the visit. A different question from the opening hours. */
  visitLength: string | null;
  city: { slug: string; name: { en: string; ar: string } };
  /** Null when no photograph was bundled for it. */
  photo: Photo | null;
}

export async function fetchCities(): Promise<City[]> {
  return getJson<City[]>('/cities', 'The cities');
}

/** Every place, or one city's. The city must be a slug the API knows: it answers 422 if not. */
export async function fetchPlaces(city?: string): Promise<Place[]> {
  const query = city === undefined ? '' : `?city=${encodeURIComponent(city)}`;
  return getJson<Place[]>(`/places${query}`, 'The places');
}
