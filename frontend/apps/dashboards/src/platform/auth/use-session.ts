import { useRouteLoaderData } from 'react-router';

import { SESSION_ROUTE_ID } from '@/platform/routing/require-session';

import type { Session } from './session';

/**
 * The signed-in customer, inside the guarded area.
 *
 * It never returns `null` and never loads: `requireSession` has already asked the API and
 * redirected anybody without a session, so a page under the guard cannot render for a stranger.
 * That is the point of putting the question in a loader — a page gets a customer, not a
 * `Customer | undefined` it has to narrow in three places.
 */
export function useSession(): Session {
  const session = useRouteLoaderData(SESSION_ROUTE_ID) as Session | undefined;

  if (session === undefined) {
    // Only reachable by calling this from outside the guard, which is a programming mistake
    // rather than something a visitor can do.
    throw new Error('useSession() was called outside a route guarded by requireSession.');
  }

  return session;
}
