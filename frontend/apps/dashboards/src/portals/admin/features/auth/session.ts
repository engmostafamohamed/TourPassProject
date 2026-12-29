import { isSignedOut } from '@tourpass/api-client';
import { authControllerWhoAmI } from '@tourpass/api-client/admin';
import type { Staff } from '@tourpass/api-client/admin/models';

/**
 * Who is signed in to the back office, asked of the API.
 *
 * **The cookie is `httpOnly`, so no script can read it** (`TP-95`). A page cannot look at the
 * browser and work out whether somebody is signed in; the only way to find out is to ask
 * `GET /auth/me`, which is why this is a request and not a variable.
 *
 * It is this portal's own file, and the client's is its own: a customer is a `Customer` from the
 * client contract and a staff member is a `Staff` from the admin one, and `D34` is explicit that
 * no portal ships another portal's code. What they share is the **redirect**, in
 * `platform/routing`.
 */

/** The signed-in staff member, with the sections their role reaches. */
export type StaffSession = Staff;

/**
 * The session, or `null` when there is none.
 *
 * **No session is not an error.** Arriving signed out is the ordinary case for a sign-in page,
 * so a 401 becomes `null` and every other failure is still thrown — a 500 or a dropped
 * connection must not be mistaken for "please sign in", or an outage would log every member of
 * staff out and send them to a form that cannot work either.
 */
export async function currentStaffSession(): Promise<StaffSession | null> {
  try {
    return await authControllerWhoAmI();
  } catch (error) {
    if (isSignedOut(error)) return null;
    throw error;
  }
}
