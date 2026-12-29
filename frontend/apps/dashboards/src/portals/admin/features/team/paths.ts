/**
 * The team screens' own addresses.
 *
 * **`TEAM_PATH` is the section's own name, and that is not a detail.** `menuFor` builds every
 * menu entry as `/<section>`, and the section this page belongs to is `team` — the same word the
 * permissions are written in (`team.view`, `team.invite`). `TP-54` guessed `/staff` for a page
 * that did not exist yet and built the lock alert's button from it, so the menu would have
 * linked to a route nothing answered. One word, taken from the section.
 *
 * `INVITE_PATH` is also written on the backend, which builds
 * `${PUBLIC_ADMIN_URL}/invite/<token>`. The two workspaces share no code by design, so each side
 * pins the exact string in its own spec and a rename fails there rather than arriving as a dead
 * link in somebody's inbox.
 */

/** The staff list, which is the `team` section's page. Also in the lock alert's email. */
export const TEAM_PATH = '/team';

/** The roles and what each one reaches. */
export const ROLES_PATH = '/team/roles';

/** Where an invitation is accepted. **Public**: the person has no account to sign in with yet. */
export const INVITE_PATH = '/invite/:token';

/** The same address with a real token in it, for a link or a redirect. */
export const invitePathFor = (token: string): string => `/invite/${token}`;
