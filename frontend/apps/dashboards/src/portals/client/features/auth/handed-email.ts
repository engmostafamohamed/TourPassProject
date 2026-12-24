/**
 * The address the step before passed along, if it passed one (`TP-425`).
 *
 * `/forgot-password` sends it in the router's own state rather than in the query string: a query
 * string is in the browser's history, in the referrer of anything the next page loads, and in any
 * log between here and there.
 *
 * Its own module, not a second export from the page: the router's state is whatever the previous
 * route put there, so this is a rule about what to believe, and ESLint is right that a page which
 * exports a function is a page fast refresh cannot reload.
 *
 * Only a string `email` is used, so arriving from the email with no state at all, or with
 * something unexpected in it, leaves an empty box rather than `[object Object]` in the field.
 */
export function emailHandedOver(state: unknown): string | undefined {
  if (typeof state !== 'object' || state === null) return undefined;

  const email: unknown = Reflect.get(state, 'email');

  return typeof email === 'string' ? email : undefined;
}
