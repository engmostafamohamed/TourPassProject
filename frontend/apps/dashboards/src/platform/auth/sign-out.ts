import { authControllerSignOut } from '@tourpass/api-client/client';

/**
 * Ends this session.
 *
 * One line, and it is a request rather than a cookie being deleted in the browser: the session
 * is a **row in PostgreSQL** (`D13`), so clearing anything client-side would leave a token that
 * still works. The server deletes the row and clears the cookie in the same reply.
 *
 * Where it does not live: this does not navigate. A caller knows where to go afterwards and a
 * platform helper does not, and a sign-out that redirects on its own cannot be reused by the
 * "sign out my other devices" screen that `TP-424` already has an endpoint for.
 */
export async function signOut(): Promise<void> {
  await authControllerSignOut();
}
