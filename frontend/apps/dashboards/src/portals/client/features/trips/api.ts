import { ApiError, isSignedOut } from '@tourpass/api-client';
import {
  cancellationControllerCancel,
  cancellationControllerCancellationPreview,
  tripsControllerOpen,
} from '@tourpass/api-client/client';
import type { CancellationPreview, CancelledTrip, Trip } from '@tourpass/api-client/client/models';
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

/** What cancelling would do, and what it did, exactly as the contract describes them. */
export type { CancellationPreview, CancelledTrip };

/**
 * What cancelling this trip would do, or `null` when this account has no such trip.
 *
 * A **loader**, like `loadTrip`, so the page never renders before it knows what the refund is:
 * criterion 1 is *"I see the refund … before I confirm"*, and a page that drew the confirm
 * button first and the figure a moment later would, for that moment, be exactly what the
 * criterion forbids.
 *
 * **404 and 422 are one answer**, the same reading as `loadTrip`: a reference that is not shaped
 * like one and a reference that belongs to somebody else are the same sentence to the person
 * reading it, and telling them apart is the only thing that would make this page a way of
 * checking whether a reference exists.
 *
 * A trip that **cannot** be cancelled is not a failure and does not come back as null: it
 * answers `200` with `problem` set, so the page can say why beside the dates.
 */
export async function loadCancellation({
  params,
  request,
}: {
  params: { ref?: string };
  request: Request;
}): Promise<CancellationPreview | null> {
  try {
    return await cancellationControllerCancellationPreview(params.ref ?? '');
  } catch (error) {
    if (isSignedOut(error)) {
      const url = new URL(request.url);
      throw redirect(signInPathFor({ pathname: url.pathname, search: url.search }));
    }

    if (error instanceof ApiError && (error.status === 404 || error.status === 422)) return null;

    throw error;
  }
}

/**
 * Cancels the trip and answers what that did.
 *
 * **It sends nothing but the reference.** There is no body on this route — no amount, no reason,
 * no confirmation flag (`D7`) — so there is no figure here for the browser to name and none for
 * anybody to tamper with: what comes back is what the policy decided.
 *
 * Failures are left to throw. The page turns a `409` into the sentence for why, and a session
 * that ran out is a 401 the router already knows how to answer.
 */
export async function cancelTrip(bookingRef: string): Promise<CancelledTrip> {
  return cancellationControllerCancel(bookingRef);
}
