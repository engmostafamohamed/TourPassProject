/** The three portals of the API the dashboards talk to. */
export type Portal = 'client' | 'agent' | 'admin';

/**
 * Where this portal's endpoints live.
 *
 * Only the origin changes between machines, so it is the only part that comes from outside; the
 * prefix is fixed for the portal and belongs in code.
 */
export function apiUrlFor(portal: Portal, host: string = location.hostname): string {
  return `${apiOrigin(host)}/api/v1/${portal}`;
}

/**
 * The API's origin, worked out at run time rather than baked in at build time.
 *
 * **This used to be `import.meta.env.VITE_API_ORIGIN ?? 'http://localhost:4000'`, and that would
 * have broken every deployed dashboard.** Vite replaces `import.meta.env` when the bundle is
 * built, and `docker-build.yml` builds the three images with no such variable set — so each one
 * shipped with `http://localhost:4000` written into it, and a customer opening
 * `app.tourpass.com` would have had their browser call *their own machine* (`TP-85`).
 *
 * Passing the origin as a build argument would fix it and cost more than it is worth: the image
 * would then be built per environment, so the bytes on production would not be the bytes CI
 * tested on staging. The hostnames are a scheme, not a configuration — the dashboards are always
 * `app.`, `partners.` and `admin.` of a domain whose API is always `api.` of the same domain
 * (infra/caddy/Caddyfile) — so the answer is derivable, and one image serves every environment.
 */
function apiOrigin(host: string): string {
  // An explicit value always wins: `compose.dev.yml` sets it, and so does anyone pointing a
  // local dashboard at a deployed API.
  const configured = import.meta.env.VITE_API_ORIGIN;
  if (configured) return configured;

  // An address is not a domain and has no `api.` sibling to point at. Checked before the labels
  // are counted, because `127.0.0.1` has four of them and the first version of this function
  // happily turned it into `https://api.0.0.1` — caught by the first test ever written in this
  // app, which until `TP-85` had none at all.
  const isAddress = /^[\d.]+$/.test(host) || host.includes(':');

  // `app.staging.tourpass.com` → `api.staging.tourpass.com`. Only the first label is replaced, so
  // the environment's own domain is kept whatever its depth. A dashboard is always a subdomain,
  // so fewer than three labels is never one.
  const labels = host.split('.');
  if (!isAddress && labels.length >= 3) return `https://api.${labels.slice(1).join('.')}`;

  // Anything else is a developer's machine: localhost, 127.0.0.1, a LAN address.
  return 'http://localhost:4000';
}
