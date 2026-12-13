import { paramsFromFilters, type ProgrammeFilters } from './filters';

/** One programme as the list endpoint returns it. Mirrors the API's own shape. */
export interface ProgrammeListItem {
  slug: string;
  title: { en: string; ar: string };
  blurb: { en: string; ar: string } | null;
  type: string;
  cities: { slug: string; name: { en: string; ar: string } }[];
  days: number;
  nights: number;
  priceFromMinor: number;
  currency: string;
  featured: boolean;
  rating: number | null;
  reviewCount: number;
}

export interface ProgrammeList {
  items: ProgrammeListItem[];
  total: number;
}

/**
 * Where the API is, as the server process sees it.
 *
 * This page renders on the server, so the request goes container-to-container inside Docker,
 * not through the browser's `localhost`. `NEXT_PUBLIC_API_URL` is the browser's address and is
 * the wrong one here; `API_URL` is the server's, and falls back to it for a developer running
 * everything on one machine.
 */
function apiBase(): string {
  return (
    process.env['API_URL'] ?? process.env['NEXT_PUBLIC_API_URL'] ?? 'http://localhost:4000/api/v1/website'
  );
}

export interface ProgrammeDay {
  dayNo: number;
  title: { en: string; ar: string };
  body: { en: string; ar: string } | null;
}

export interface ProgrammeDetail extends ProgrammeListItem {
  highlights: string[];
  includes: string[];
  excludes: string[];
  itinerary: ProgrammeDay[];
  guide: { name: string; languages: string[]; rating: number | null } | null;
  terms: { depositPct: number; balanceDueDays: number; freeCancellationHours: number };
  gallery: { storageKey: string; alt: { en: string; ar: string } | null }[];
  seo: { title: { en: string; ar: string }; description: { en: string; ar: string } };
}

/**
 * One programme, or null when there is no such published programme.
 *
 * A 404 from the API is not an error here — it is the answer, and the page turns it into
 * Next's own not-found. Anything else is a failure and is allowed to throw.
 */
export async function fetchProgramme(slug: string): Promise<ProgrammeDetail | null> {
  const response = await fetch(`${apiBase()}/programmes/${encodeURIComponent(slug)}`, {
    cache: 'no-store',
    headers: { accept: 'application/json' },
  });

  if (response.status === 404) return null;
  if (!response.ok) {
    throw new Error(`The programme could not be loaded (${String(response.status)}).`);
  }

  return (await response.json()) as ProgrammeDetail;
}

export interface DepartureOption {
  date: string;
  seatsLeft: number;
  full: boolean;
  guaranteed: boolean;
  bookable: boolean;
  waitlistOpen: boolean;
  priceOverrideMinor: number | null;
}

export interface Departures {
  onRequest: boolean;
  paused: boolean;
  items: DepartureOption[];
}

/**
 * The open departures for one programme.
 *
 * Asked for separately from the programme itself: seats change while somebody reads the page
 * and the itinerary does not, so this is the half that will be refreshed on its own.
 */
export async function fetchDepartures(slug: string): Promise<Departures> {
  const response = await fetch(`${apiBase()}/programmes/${encodeURIComponent(slug)}/departures`, {
    cache: 'no-store',
    headers: { accept: 'application/json' },
  });

  if (!response.ok) {
    throw new Error(`The departures could not be loaded (${String(response.status)}).`);
  }

  return (await response.json()) as Departures;
}

/**
 * The programmes matching a set of filters.
 *
 * `no-store`: seats, prices and what is published change during the day, and a cached list is
 * how a visitor books a departure that filled an hour ago. Caching belongs here later as a
 * short revalidate with a tag the publish step clears — a decision, not a default.
 */
export async function fetchProgrammes(filters: ProgrammeFilters): Promise<ProgrammeList> {
  const query = paramsFromFilters(filters).toString();
  const url = `${apiBase()}/programmes${query ? `?${query}` : ''}`;

  const response = await fetch(url, { cache: 'no-store', headers: { accept: 'application/json' } });

  if (!response.ok) {
    // The page turns this into an "we could not load these" state. The detail goes to the
    // server log, never to the visitor.
    throw new Error(`The programme list could not be loaded (${String(response.status)}).`);
  }

  return (await response.json()) as ProgrammeList;
}

export interface ProgrammeReview {
  id: string;
  rating: number;
  body: string | null;
  reply: string | null;
  featured: boolean;
  /** The traveller's first name: all a public page is given, and all it needs. */
  author: string;
  /** An instant in UTC. The day shown is Cairo's, decided here rather than by the API (D12). */
  writtenAt: string;
}

export interface ProgrammeReviews {
  items: ProgrammeReview[];
  total: number;
  rating: { average: number | null; count: number };
}

/**
 * What travellers said about one programme.
 *
 * Its own request, like the departures: this is the part that grows with every trip, and the
 * page is worth showing without it if it fails.
 */
export async function fetchProgrammeReviews(slug: string): Promise<ProgrammeReviews> {
  const response = await fetch(`${apiBase()}/programmes/${encodeURIComponent(slug)}/reviews`, {
    cache: 'no-store',
    headers: { accept: 'application/json' },
  });

  if (!response.ok) {
    throw new Error(`The reviews could not be loaded (${String(response.status)}).`);
  }

  return (await response.json()) as ProgrammeReviews;
}
