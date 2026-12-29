import { authControllerSignOut } from '@tourpass/api-client/admin';

/**
 * Ends this session.
 *
 * A request rather than a cookie deleted in the browser: the session is a **row in PostgreSQL**
 * (`D13`), so clearing anything client-side would leave a token that still works. The server
 * revokes the row and clears the cookie in the same reply.
 *
 * It does not navigate. A caller knows where to go afterwards and a helper does not.
 */
export async function signOutOfAdmin(): Promise<void> {
  await authControllerSignOut();
}
