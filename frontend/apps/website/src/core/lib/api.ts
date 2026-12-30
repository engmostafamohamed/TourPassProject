import { PHASE_PRODUCTION_BUILD } from 'next/constants';

/**
 * Where the website asks the API, and how.
 *
 * One file so the address is decided once. `features/programmes/api.ts` carried its own copy
 * of `apiBase` while it was the only feature that fetched anything; with three features asking
 * it is one function, in the place `docs/structure/structure.txt` names for it.
 */

/**
 * The API's address, as the server process sees it.
 *
 * These pages render on the server, so the request goes container-to-container inside Docker
 * and not through the browser's `localhost`. `NEXT_PUBLIC_API_URL` is the browser's address and
 * is the wrong one here; `API_URL` is the server's, and falls back to it for a developer
 * running everything on one machine.
 */
export function apiBase(): string {
  const configured = process.env['API_URL'] ?? process.env['NEXT_PUBLIC_API_URL'];
  if (configured) return configured;

  // A fallback is a developer's convenience and a deployed outage. On a server this address is
  // the machine the renderer happens to be running on, so every page renders "could not be
  // loaded" and the log says a connection was refused — which reads as the API being down
  // rather than as this variable being unset. Both compose files set it; if one stops, say so.
  //
  // `NODE_ENV` alone is the wrong question, and asking it that way broke the build: `next build`
  // sets it to `production` and prerenders these pages, with no API anywhere — CI builds the
  // image with nothing running. The phase is what separates building from serving.
  if (process.env['NODE_ENV'] === 'production' && process.env['NEXT_PHASE'] !== PHASE_PRODUCTION_BUILD) {
    throw new Error('API_URL is not set, so the website has no API to ask.');
  }

  return 'http://localhost:4000/api/v1/website';
}

/**
 * One GET, parsed, or an error naming what could not be loaded.
 *
 * `no-store`: seats, prices and what is published change during the day, and a cached page is
 * how a visitor books a departure that filled an hour ago. Caching belongs here later as a
 * short revalidate with a tag the publish step clears — a decision, not a default.
 *
 * The status goes in the message for the server log; `what` is there so the log says which
 * request failed. Neither reaches the visitor: the page decides what to show instead.
 */
export async function getJson<T>(path: string, what: string): Promise<T> {
  const response = await fetch(`${apiBase()}${path}`, {
    cache: 'no-store',
    headers: { accept: 'application/json' },
  });

  if (!response.ok) {
    throw new Error(`${what} could not be loaded (${String(response.status)}).`);
  }

  return (await response.json()) as T;
}

/**
 * The same GET, answering `null` for a 404 instead of throwing.
 *
 * A content page that is not published answers 404, and that is not a failure: it is the page
 * being a draft, which the route turns into Next's own `notFound()`. `getJson` cannot express
 * the difference \u2014 every non-2xx is "could not be loaded" \u2014 and a page that rendered
 * "something went wrong" for a draft would send somebody to the log for a working product.
 *
 * Only 404. A 422, a 500 or a refused connection still throws, because those really are
 * failures and a page that quietly 404s on them hides an outage behind a missing-page screen.
 */
export async function getJsonOrNull<T>(path: string, what: string): Promise<T | null> {
  const response = await fetch(`${apiBase()}${path}`, {
    cache: 'no-store',
    headers: { accept: 'application/json' },
  });

  if (response.status === 404) return null;

  if (!response.ok) {
    throw new Error(`${what} could not be loaded (${String(response.status)}).`);
  }

  return (await response.json()) as T;
}
