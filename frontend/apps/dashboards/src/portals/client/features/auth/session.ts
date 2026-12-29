import { isSignedOut } from '@tourpass/api-client';
import { authControllerWhoAmI } from '@tourpass/api-client/client';
import type { Customer } from '@tourpass/api-client/client/models';

/**
 * Who is signed in, asked of the API.
 *
 * **The cookie is `httpOnly`, so no script can read it** (`TP-95`). A page cannot look at the
 * browser and work out whether somebody is signed in; the only way to find out is to ask
 * `GET /auth/me`, which is why this is a request and not a variable.
 */

/** The signed-in customer. The client portal's actor is a customer and nothing else. */
export type Session = Customer;

/**
 * The session, or `null` when there is none.
 *
 * **No session is not an error.** Arriving signed out is the ordinary case for a sign-in page,
 * so a 401 becomes `null` and every other failure is still thrown — a 500 or a dropped
 * connection must not be mistaken for "please sign in", or an outage would log everybody out
 * and send them to a form that cannot work either.
 */
export async function currentSession(): Promise<Session | null> {
  try {
    return await authControllerWhoAmI();
  } catch (error) {
    if (isSignedOut(error)) return null;
    throw error;
  }
}
