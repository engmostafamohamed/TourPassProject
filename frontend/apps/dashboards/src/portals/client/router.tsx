import { createBrowserRouter } from 'react-router';

import { SESSION_ROUTE_ID, requireSession } from '@/platform/routing/require-session';
import { HOME_PATH, SIGN_IN_PATH } from '@/platform/routing/return-to';

import { SignInPage } from './features/auth';
import { HomePage } from './features/home';
import { NotFoundPage } from './features/not-found';

/**
 * Every route of the client dashboard (`D44`'s minimum shell).
 *
 * **The catch-all is inside the guard, not beside it.** This portal is private end to end — the
 * sign-in form is its only public page — so an unknown address is only ever answered to somebody
 * signed in, and whether a path exists here is not something to tell an anonymous visitor. It
 * also means the remembered destination works for *every* address from the day `TP-49` adds one:
 * `/trips/abc` sends them to the form and brings them back, with no route list to keep in step.
 */
export const router = createBrowserRouter([
  { path: SIGN_IN_PATH, Component: SignInPage },
  {
    path: HOME_PATH,
    id: SESSION_ROUTE_ID,
    loader: requireSession,
    // No `Component`: a route with children and none renders its `<Outlet/>`, which is all a
    // layout with nothing in it would do. The shell arrives with the first page that needs one.
    children: [
      { index: true, Component: HomePage },
      { path: '*', Component: NotFoundPage },
    ],
  },
]);
