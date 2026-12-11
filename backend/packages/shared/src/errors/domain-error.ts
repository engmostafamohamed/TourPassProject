import { type ErrorCode, statusFor } from './error-codes.js';

/**
 * The one error a domain module throws.
 *
 * A module knows that a departure is full. It does not know about HTTP, and must not: the same
 * rule runs from an endpoint, from a background job and from a test. So it throws this, and the
 * HTTP layer is the only place that turns it into a status and a body
 * (`platform/http/problem-details.filter.ts`).
 *
 * Anything thrown that is not a DomainError is a bug, and is reported as INTERNAL with its
 * detail logged and never returned.
 */
export class DomainError extends Error {
  readonly code: ErrorCode;
  readonly status: number;

  /**
   * Extra fields the client can use: which field failed, how many seats are left, when a hold
   * expired. **Never anything private** — this is returned to the caller as it is.
   */
  readonly details?: Readonly<Record<string, unknown>>;

  constructor(code: ErrorCode, message: string, details?: Record<string, unknown>) {
    super(message);
    this.name = 'DomainError';
    this.code = code;
    this.status = statusFor(code);
    this.details = details;
  }
}

/** True when an unknown thrown value is one of ours. Survives being thrown across modules. */
export const isDomainError = (error: unknown): error is DomainError =>
  error instanceof DomainError ||
  (typeof error === 'object' && error !== null && (error as { name?: unknown }).name === 'DomainError');
