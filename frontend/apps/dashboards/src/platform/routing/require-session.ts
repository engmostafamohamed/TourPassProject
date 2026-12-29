import { redirect } from 'react-router';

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
 *
 * **Who is signed in is the portal's question, and where to send them is not.** A customer is a
 * `Customer` from the client contract and a staff member is a `Staff` from the admin one, and
 * `D34` is explicit that no portal ships another portal's code — so each portal passes its own
 * `GET /auth/me`, and the one thing that would be a bug written twice, remembering the address
 * somebody was heading for, lives here.
 */

/** Named, so `useSession()` can find this route's data from anywhere inside it. */
export const SESSION_ROUTE_ID = 'session';

/** What a loader is given. Only the URL matters here. */
interface LoaderArgs {
  request: Request;
}

/**
 * A loader that answers the session, or redirects to the sign-in form remembering where they
 * were going.
 *
 * `throw redirect(...)` is how react-router's data API returns early — the throw is the router's
 * own protocol, not an error.
 */
export function sessionGuard<T>(ask: () => Promise<T | null>): (args: LoaderArgs) => Promise<T> {
  return async ({ request }: LoaderArgs): Promise<T> => {
    const session = await ask();
    if (session !== null) return session;

    const url = new URL(request.url);
    throw redirect(signInPathFor({ pathname: url.pathname, search: url.search }));
  };
}
