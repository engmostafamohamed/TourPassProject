import { useRouteLoaderData } from 'react-router';

import { SESSION_ROUTE_ID } from '@/platform/routing/require-session';

/**
 * Whoever is signed in, inside the guarded area.
 *
 * It never returns `null` and never loads: the guard has already asked the API and redirected
 * anybody without a session, so a page under it cannot render for a stranger. That is the point
 * of putting the question in a loader — a page gets a person, not a `Person | undefined` it has
 * to narrow in three places.
 *
 * Generic in who that is, because the client portal's session is a customer and the admin's is a
 * staff member with their section levels. The cast is the router's own: loader data is `unknown`
 * to it, and the route that produced it is the one place that knows the shape.
 */
export function useSession<T>(): T {
  const session = useRouteLoaderData(SESSION_ROUTE_ID) as T | undefined;

  if (session === undefined) {
    // Only reachable by calling this from outside the guard, which is a programming mistake
    // rather than something a visitor can do.
    throw new Error('useSession() was called outside a route guarded by a session loader.');
  }

  return session;
}
