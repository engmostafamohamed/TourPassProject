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
