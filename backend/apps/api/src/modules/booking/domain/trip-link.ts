/**
 * Where a customer's own trip lives, for the links this product mails them.
 *
 * One function rather than a template string at each call site, because there are two of them
 * already — the confirmation's *"Open my trip"* and the reminder's *"Pay the balance"* — and the
 * page they name does not exist yet (`TP-49`, `UC-B10`). The day it is built under a different
 * path, one file changes; two copies of this would be one copy and a dead link, which is the
 * mistake this repository has now recorded six times.
 *
 * **The path is the prototype's own.** Its notification carries `go: { view: 'trips', ref }`
 * (`addNote` in `pxRemind`) and `docs/SCREENS.md` lists `trips` among the client app's views, so
 * the reference is part of the address rather than something the page asks for afterwards: a
 * customer who followed a link and then had to find their booking again has been sent to the
 * wrong place.
 *
 * The base address is never written down here. It comes from `PUBLIC_APP_URL`, so moving the
 * client dashboard to another host is one environment variable and a restart.
 */
export function tripLink(appUrl: string, reference: string): string {
  return `${appUrl.replace(/\/$/, '')}/trips/${encodeURIComponent(reference)}`;
}
