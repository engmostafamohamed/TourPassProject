/**
 * What the API returns when something goes wrong, and how a screen turns it into words.
 *
 * The body is RFC 9457 problem details with a stable `code` added. **The client chooses the
 * sentence, not the server:** the server's `title` is for a developer reading a log, in English,
 * while the person reading the screen gets their own language. So a screen branches on `code`
 * and looks up a translation key — it never shows `title`.
 */

/** The error body, exactly as `ProblemDetails` in every portal's contract. */
export interface ProblemDetails {
  code: string;
  status: number;
  /** For the developer. Never rendered to a person. */
  title: string;
  /** Safe extra fields: which field failed, how many seats are left. */
  details?: Record<string, unknown>;
  /** The same id as the `x-request-id` header. Worth quoting in a support ticket. */
  requestId: string;
}

/**
 * A failed request, as the rest of the frontend sees it.
 *
 * Thrown for every non-2xx reply, so a caller never has to check `response.ok` — and a network
 * failure arrives the same way as a refusal, with `code: 'NETWORK'`.
 */
export class ApiError extends Error {
  readonly code: string;
  readonly status: number;
  readonly details: Record<string, unknown>;
  readonly requestId: string;

  constructor(problem: ProblemDetails) {
    // The developer-facing message. A screen reads `code`, never this.
    super(`${problem.code}: ${problem.title}`);
    this.name = 'ApiError';
    this.code = problem.code;
    this.status = problem.status;
    this.details = problem.details ?? {};
    this.requestId = problem.requestId;
  }
}

/** The translation key for an error, e.g. `errors.DEPARTURE_FULL`. */
export const translationKeyFor = (error: unknown): string =>
  `errors.${error instanceof ApiError ? error.code : 'UNKNOWN'}`;

/** Did the session run out? The caller is asked to sign in again rather than shown an error. */
export const isSignedOut = (error: unknown): boolean =>
  error instanceof ApiError && error.code === 'UNAUTHENTICATED';

/**
 * Is it worth trying again?
 *
 * Only the failures that are about the moment, not the request: a dropped connection, a server
 * that fell over, a rate limit. Retrying a 422 just sends the same wrong body again.
 */
export const isWorthRetrying = (error: unknown): boolean =>
  error instanceof ApiError && (error.status >= 500 || error.code === 'NETWORK' || error.status === 429);
