/**
 * Where a trip lives in this portal.
 *
 * **The backend builds this address too.** `modules/booking/domain/trip-link.ts` puts
 * `${PUBLIC_APP_URL}/trips/<ref>` in every confirmation and every balance reminder, so the two
 * workspaces agree on one string — and they share no code by design, which is why each side pins
 * it with a test of its own. A rename that happened on one side only would be a dead link in
 * somebody's inbox, found by a customer rather than by a build.
 */

/** The route pattern react-router matches. */
export const TRIP_PATH = '/trips/:ref';

/** The address of one trip, as the emails write it. */
export function tripPath(ref: string): string {
  return `/trips/${encodeURIComponent(ref)}`;
}

/**
 * Where cancelling that trip lives.
 *
 * A route of its own rather than a dialog, because criterion 1 asks that the refund be **read
 * before it is confirmed** — and an address somebody can be sent, bookmark or reload is what that
 * means in a browser. The opposite call from `pay-balance-page.tsx`, which `TP-50` deliberately
 * did not build: paying the balance offers no choice, so a page holding one button would have
 * been a page for nothing.
 */
export const TRIP_CANCEL_PATH = '/trips/:ref/cancel';

/** The address of one trip's cancellation. */
export function tripCancelPath(ref: string): string {
  return `/trips/${encodeURIComponent(ref)}/cancel`;
}
