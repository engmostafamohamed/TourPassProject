import { ApiError, type ProblemDetails } from './errors.js';

/**
 * The one fetch every generated call goes through.
 *
 * Three things it guarantees, so no screen has to remember them:
 *
 *   the session cookie is sent — it is httpOnly, so no script can read it and attach it by hand;
 *   a non-2xx reply becomes an `ApiError` with the server's code, never a silent `undefined`;
 *   a network failure arrives as the same `ApiError`, so one catch handles both.
 */

/**
 * Where the API is.
 *
 * The app says, this package does not look. The three dashboards are Vite apps and read
 * `import.meta.env`; the website is Next.js and has no such thing — so a shared package that
 * read either one would break the other. Each app calls this once from its entry point with the
 * origin from its own configuration.
 *
 * Empty by default, which means same-origin: the right answer behind a reverse proxy, and
 * harmless in a test.
 */
let apiOrigin = '';

export function configureApi(options: { origin: string }): void {
  apiOrigin = options.origin.replace(/\/$/, '');
}

export interface ApiFetchOptions extends Omit<RequestInit, 'body'> {
  url: string;
  method: string;
  data?: unknown;
  params?: Record<string, unknown>;
}

export async function apiFetch<T>({
  url,
  method,
  data,
  params,
  headers,
  ...rest
}: ApiFetchOptions): Promise<T> {
  const response = await fetch(`${apiOrigin}${url}${queryString(params)}`, {
    ...rest,
    method,
    // The whole point: the browser attaches the httpOnly session cookie. Without this a signed-in
    // request looks anonymous and every call comes back 401.
    credentials: 'include',
    headers: {
      ...(data === undefined ? {} : { 'content-type': 'application/json' }),
      ...headers,
    },
    ...(data === undefined ? {} : { body: JSON.stringify(data) }),
  }).catch((cause: unknown) => {
    // Offline, DNS, a dropped connection. Given a code of its own so a caller can tell "we could
    // not ask" from "the server said no".
    throw new ApiError({
      code: 'NETWORK',
      status: 0,
      title: cause instanceof Error ? cause.message : 'The request did not reach the server.',
      requestId: 'none',
    });
  });

  if (!response.ok) throw new ApiError(await problemFrom(response));

  // 204, and any other reply with nothing in it.
  if (response.status === 204 || response.headers.get('content-length') === '0') {
    return undefined as T;
  }

  return (await response.json()) as T;
}

/**
 * The problem document, or something honest when the reply is not one.
 *
 * A gateway timing out or a proxy returning HTML is still a failure the caller must see, and it
 * must arrive in the same shape as every other.
 */
async function problemFrom(response: Response): Promise<ProblemDetails> {
  const fallback: ProblemDetails = {
    code: 'UNKNOWN',
    status: response.status,
    title: response.statusText || 'The server returned an error.',
    requestId: response.headers.get('x-request-id') ?? 'none',
  };

  try {
    const body = (await response.json()) as Partial<ProblemDetails>;
    return typeof body.code === 'string' ? { ...fallback, ...body, code: body.code } : fallback;
  } catch {
    return fallback;
  }
}

/** `?from=2027-01-01&pax=2`, with empty values left out rather than sent as blank. */
function queryString(params?: Record<string, unknown>): string {
  if (!params) return '';

  const query = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value === undefined || value === null || value === '') continue;
    for (const one of Array.isArray(value) ? value : [value]) query.append(key, String(one));
  }

  const text = query.toString();
  return text ? `?${text}` : '';
}
