/**
 * Where to send somebody after they sign in — `TP-48`'s first acceptance criterion,
 * *"I am returned to the page I wanted"*, which is the whole reason `D44` builds a router now.
 *
 * It is two pure functions on purpose. A guard that redirects is a component tree a test has to
 * render; the question *"where does this go"* is a string, and D29 chose `react-router`'s
 * declarative form for exactly this reason. Both are tested in `return-to.spec.ts`.
 */

/** The portal's sign-in route. One place, so the guard and the form cannot disagree. */
export const SIGN_IN_PATH = '/sign-in';

/** Where somebody goes when nothing better is known. */
export const HOME_PATH = '/';

/** The query parameter that carries the destination. */
export const NEXT_PARAM = 'next';

/**
 * The sign-in URL to send a signed-out visitor to, remembering where they were headed.
 *
 * `pathname + search` and never the origin: what goes in the parameter is read back by
 * `returnTo` below, which accepts a path and nothing else.
 */
export function signInPathFor(from: { pathname: string; search?: string }): string {
  const wanted = `${from.pathname}${from.search ?? ''}`;

  // Remembering the sign-in page itself would bounce somebody back to it after they signed in.
  if (from.pathname === SIGN_IN_PATH || wanted === HOME_PATH) return SIGN_IN_PATH;

  return `${SIGN_IN_PATH}?${NEXT_PARAM}=${encodeURIComponent(wanted)}`;
}

/**
 * The path to go to after signing in, from whatever the query string says.
 *
 * **Only a path on this site, never a URL.** A sign-in page that redirects wherever its query
 * string points is an open redirect, and the most convincing phishing link there is: the address
 * bar shows the real `app.tourpass.com/sign-in`, the form is genuine, and the visitor lands on
 * somebody else's copy of it afterwards and types their password again. So anything that is not
 * a single leading slash — an absolute URL, a protocol-relative `//host`, a `javascript:` — is
 * dropped for the home page rather than trusted.
 */
export function returnTo(search: string | URLSearchParams): string {
  const params = typeof search === 'string' ? new URLSearchParams(search) : search;
  const wanted = params.get(NEXT_PARAM);

  if (wanted === null || !isSamePath(wanted)) return HOME_PATH;

  return wanted;
}

/**
 * Is this a path on this site?
 *
 * One leading slash and no second one. `//evil.example` is a URL a browser follows off-site,
 * and `\\` is the same thing to some browsers because they normalise backslashes in a path, so
 * both are refused.
 */
function isSamePath(wanted: string): boolean {
  return wanted.startsWith('/') && !wanted.startsWith('//') && !wanted.startsWith('/\\');
}
