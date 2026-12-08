/** The three portals of the API the dashboards talk to. */
export type Portal = 'client' | 'agent' | 'admin';

/**
 * Where this portal's endpoints live.
 *
 * Only the origin changes between machines, so it is the only part that comes from the
 * environment; the prefix is fixed for the portal and belongs in code.
 */
export function apiUrlFor(portal: Portal): string {
  const origin = import.meta.env.VITE_API_ORIGIN ?? 'http://localhost:4000';
  return `${origin}/api/v1/${portal}`;
}
