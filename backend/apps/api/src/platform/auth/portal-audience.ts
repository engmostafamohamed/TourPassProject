import type { SessionAudience } from './session-cookie.js';

/**
 * Which session a request's path belongs to.
 *
 * The route prefix already says which portal a request is for, so the audience is read from the
 * path rather than declared on each controller. Nothing to remember and nothing to forget: a new
 * controller under `/api/v1/admin` is a staff route the moment it exists, and a staff cookie
 * sent to `/api/v1/client` is not read at all.
 *
 * The table is the one in CLAUDE.md, in code.
 */
const BY_PREFIX: ReadonlyArray<readonly [prefix: string, audience: SessionAudience | null]> = [
  // The website is public, but a customer may be signed in while reading it — the cookie is on
  // `.tourpass.com` for exactly this, so "hello, Nour" works before they open the dashboard.
  ['website', 'customer'],
  ['client', 'customer'],
  ['agent', 'agent'],
  ['admin', 'staff'],
  // A webhook is a machine with a signature, not a person with a cookie. Reading a session here
  // would be the start of letting a browser call it.
  ['webhooks', null],
];

/**
 * The portal prefix of a path, or `undefined` for a path outside the portals (`/api/v1/health`).
 *
 * Takes the path as Express gives it, with or without the global prefix.
 */
export function audienceForPath(path: string): SessionAudience | null | undefined {
  const segments = path.split('/').filter((segment) => segment.length > 0);
  // Skip `api` and `v1` when they are there; a path is matched on its portal segment alone.
  const portal = segments[0] === 'api' ? segments[2] : segments[0];
  if (!portal) return undefined;

  return BY_PREFIX.find(([prefix]) => prefix === portal)?.[1];
}
