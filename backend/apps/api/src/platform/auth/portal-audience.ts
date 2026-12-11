import { type Portal, portalOfPath } from '@tourpass/shared';

import type { SessionAudience } from './session-cookie.js';

/**
 * Which session a request's path belongs to.
 *
 * The route prefix already says which portal a request is for, so the audience is read from the
 * path rather than declared on each controller. Nothing to remember and nothing to forget: a new
 * controller under `/api/v1/admin` is a staff route the moment it exists, and a staff cookie
 * sent to `/api/v1/client` is not read at all.
 *
 * `Record<Portal, …>` is deliberate: adding a portal to the shared list will not compile until
 * someone has said which session it reads, or that it reads none.
 */
const AUDIENCE_OF: Readonly<Record<Portal, SessionAudience | null>> = {
  // The website is public, but a customer may be signed in while reading it — the cookie is on
  // `.tourpass.com` for exactly this, so "hello, Nour" works before they open the dashboard.
  website: 'customer',
  client: 'customer',
  agent: 'agent',
  admin: 'staff',
  // A webhook is a machine with a signature, not a person with a cookie. Reading a session here
  // would be the start of letting a browser call it.
  webhooks: null,
};

/**
 * The audience for a path: a session to read, `null` for a portal that has none, and `undefined`
 * for a path outside the portals (`/api/v1/health`).
 */
export function audienceForPath(path: string): SessionAudience | null | undefined {
  const portal = portalOfPath(path);
  return portal ? AUDIENCE_OF[portal] : undefined;
}
