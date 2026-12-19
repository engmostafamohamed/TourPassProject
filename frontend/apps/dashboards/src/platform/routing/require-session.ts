import { redirect } from 'react-router';

import { currentSession, type Session } from '@/platform/auth/session';

import { signInPathFor } from './return-to';

/**
 * The guard: everything inside this route needs somebody signed in.
 *
 * It is a **loader**, not a component that renders `null` and calls `navigate` in an effect.
 * `D29` chose `react-router`'s declarative form for this reason: the guard runs before anything
 * is drawn, so a signed-out visitor never sees a flash of the page they are not allowed, and the
 * redirect is a value a test can read instead of a tree it has to render.
 *
 * **And there is no component beside it** — `structure.txt` planned `require-session.tsx`, and a
 * route with children and no `Component` already renders its `<Outlet/>`, so the component would
 * have been three lines that do what the router does by default. Keeping the file free of JSX
 * also keeps it free of the fast-refresh rule, which fires on a module exporting both a component
 * and a function.
 */

/** Named, so `useSession()` can find this route's data from anywhere inside it. */
export const SESSION_ROUTE_ID = 'session';

/**
 * Who is signed in, or a redirect to the sign-in form remembering where they were going.
 *
 * `throw redirect(...)` is how react-router's data API returns early — the throw is the router's
 * own protocol, not an error.
 */
export async function requireSession({ request }: { request: Request }): Promise<Session> {
  const session = await currentSession();
  if (session !== null) return session;

  const url = new URL(request.url);
  throw redirect(signInPathFor({ pathname: url.pathname, search: url.search }));
}
