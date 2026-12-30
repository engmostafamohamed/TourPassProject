import { createBrowserRouter } from 'react-router';

import { SESSION_ROUTE_ID, sessionGuard } from '@/platform/routing/require-session';
import { HOME_PATH, SIGN_IN_PATH } from '@/platform/routing/return-to';

import { currentSession } from './features/auth/session';
import {
  FORGOT_PASSWORD_PATH,
  ForgotPasswordPage,
  RESET_PASSWORD_PATH,
  ResetPasswordPage,
  SignInPage,
} from './features/auth';
import { HomePage } from './features/home';
import {
  INVOICE_PATH,
  INVOICES_PATH,
  InvoicePage,
  InvoicesPage,
  loadInvoice,
  loadInvoices,
} from './features/invoices';
import { NotFoundPage } from './features/not-found';
import {
  TRIP_CANCEL_PATH,
  TRIP_PATH,
  TripCancelPage,
  TripPage,
  loadCancellation,
  loadTrip,
} from './features/trips';

/**
 * Every route of the client dashboard (`D44`'s minimum shell).
 *
 * **Three public routes now, not one.** `TP-425` added the two a forgotten password needs, and
 * `/reset-password` is the address the emailed button opens — so it has to be a route whether or
 * not anybody came through `/forgot-password` to reach it.
 *
 * **The catch-all is inside the guard, not beside it.** This portal is private end to end — the
 * sign-in form is its only public page — so an unknown address is only ever answered to somebody
 * signed in, and whether a path exists here is not something to tell an anonymous visitor. It
 * also means the remembered destination works for *every* address: `/trips/abc` sends them to
 * the form and brings them back, with no route list to keep in step. `TP-49` is the first page to
 * rely on it, and it is what the confirmation email's button opens.
 */
/**
 * Built on demand, never at import time.
 *
 * `createBrowserRouter` ends with `.initialize()`, so the initial location's loaders run the
 * moment it is called — and a module that calls it at the top level runs them while `main.tsx`
 * is still on its import list, before `configureApi` has said where the API is. The guard then
 * asked the dashboard's own origin for `/auth/me`, the dev server answered its `index.html`, and
 * the page died on `Unexpected token '<'`. A factory puts the order in `main.tsx`, where it can
 * be read, instead of in the order of two import statements, where an editor that sorts imports
 * can silently change it.
 */
export function createClientRouter() {
  return createBrowserRouter([
    { path: SIGN_IN_PATH, Component: SignInPage },
    { path: FORGOT_PASSWORD_PATH, Component: ForgotPasswordPage },
    { path: RESET_PASSWORD_PATH, Component: ResetPasswordPage },
    {
      path: HOME_PATH,
      id: SESSION_ROUTE_ID,
      loader: sessionGuard(currentSession),
      // No `Component`: a route with children and none renders its `<Outlet/>`, which is all a
      // layout with nothing in it would do. The shell arrives with the first page that needs one.
      children: [
        { index: true, Component: HomePage },
        // Inside the guard, so a customer following the link from their email signs in first and
        // lands back on this address. Its own loader fetches the trip, for the same reason the
        // guard is one: the page never renders before it knows.
        { path: TRIP_PATH, Component: TripPage, loader: loadTrip },
        // Its own address rather than a dialog, because the refund has to be read before it is
        // confirmed and an address can be reloaded, bookmarked and linked to (UC-B13).
        { path: TRIP_CANCEL_PATH, Component: TripCancelPage, loader: loadCancellation },
        // Both inside the guard: an invoice number is a sequence, so whether one exists is not
        // something to answer to anybody who is not the account it was issued to (`TP-51`).
        { path: INVOICES_PATH, Component: InvoicesPage, loader: loadInvoices },
        { path: INVOICE_PATH, Component: InvoicePage, loader: loadInvoice },
        { path: '*', Component: NotFoundPage },
      ],
    },
  ]);
}
