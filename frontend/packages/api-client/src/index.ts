/**
 * The shared half of the API client: the fetch and the error type.
 *
 * The generated half is **not** re-exported here on purpose. An app imports its own portal and
 * only its own — `@tourpass/api-client/admin` — so the website cannot reach an admin endpoint
 * even by accident, because the function is not in what it imported (D6, D34).
 */

export { apiFetch, configureApi, type ApiFetchOptions } from './http.js';
export { ApiError, isSignedOut, isWorthRetrying, translationKeyFor, type ProblemDetails } from './errors.js';
