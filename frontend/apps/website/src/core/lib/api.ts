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
  return (
    process.env['API_URL'] ?? process.env['NEXT_PUBLIC_API_URL'] ?? 'http://localhost:4000/api/v1/website'
  );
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
