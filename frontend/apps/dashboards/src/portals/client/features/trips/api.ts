import { ApiError, isSignedOut } from '@tourpass/api-client';
import { tripsControllerOpen } from '@tourpass/api-client/client';
import type { Trip } from '@tourpass/api-client/client/models';
import { redirect } from 'react-router';

import { signInPathFor } from '@/platform/routing/return-to';

/** One of my trips, exactly as the contract describes it. */
export type { Trip };

/**
 * The trip this route is for, or `null` when this account has no such trip.
 *
 * A **loader**, like `requireSession`, so the page never renders before it knows: no spinner, no
 * flash of an empty trip, and the answer is a value a test reads rather than a tree it renders.
 *
 * **404 and 422 are one answer here, and that is deliberate.** A reference that is not shaped
 * like one and a reference that belongs to somebody else are the same sentence to the person
 * reading it — *we have no trip with that reference* — and telling them apart is the only thing
 * that would turn this page into a way of checking whether a reference exists.
 *
 * Anything else is left to throw. A session that ran out between the guard and this call sends
 * them to sign in again remembering where they were going; a 500 is not something to paper over
 * with an empty trip.
 */
export async function loadTrip({
  params,
  request,
}: {
  params: { ref?: string };
  request: Request;
}): Promise<Trip | null> {
  try {
    return await tripsControllerOpen(params.ref ?? '');
  } catch (error) {
    if (isSignedOut(error)) {
      const url = new URL(request.url);
      throw redirect(signInPathFor({ pathname: url.pathname, search: url.search }));
    }

    if (error instanceof ApiError && (error.status === 404 || error.status === 422)) return null;

    throw error;
  }
}
