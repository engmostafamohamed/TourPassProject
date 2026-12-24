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
