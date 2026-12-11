/**
 * The portals, and the route prefix each one answers on.
 *
 * A portal is a front door to the same application: who is behind it, which cookie it reads and
 * which contract it publishes all follow from this list. The prefix is the second half of
 * `/api/v1/<prefix>/…` (INFRASTRUCTURE.md §6.5), and it is what both the session middleware and
 * the contract generator match on — so the two can never disagree about where a portal starts.
 */

export const PORTALS = ['website', 'client', 'agent', 'admin', 'webhooks'] as const;

export type Portal = (typeof PORTALS)[number];

/**
 * The four portals a frontend app talks to, and therefore the four that get an OpenAPI file.
 *
 * `webhooks` is left out on purpose: a payment provider calls it with a signature, not a browser
 * with a session, and no app of ours generates a client for it. Its endpoints are documented
 * where they are built, for the people who configure the provider.
 */
export const CONTRACT_PORTALS = ['website', 'client', 'agent', 'admin'] as const;

export type ContractPortal = (typeof CONTRACT_PORTALS)[number];

const PORTAL_SET: ReadonlySet<string> = new Set(PORTALS);

export const isPortal = (value: string): value is Portal => PORTAL_SET.has(value);

/**
 * The portal a request path belongs to, or `undefined` for a path outside them (`/api/v1`).
 *
 * Takes the path with or without the global prefix, so it works on an Express request and on a
 * key of an OpenAPI document alike.
 */
export function portalOfPath(path: string): Portal | undefined {
  const segments = path.split('/').filter((segment) => segment.length > 0);
  // Skip `api` and `v1` when they are there; a path is matched on its portal segment alone.
  const candidate = segments[0] === 'api' ? segments[2] : segments[0];
  return candidate && isPortal(candidate) ? candidate : undefined;
}
