import { type ArgumentsHost, Catch, type ExceptionFilter, HttpException, Logger } from '@nestjs/common';
import { type DomainError, type ErrorCode, isDomainError } from '@tourpass/shared';
import type { Request, Response } from 'express';

import { reportError } from '../observability/sentry.js';
import { REQUEST_ID_HEADER } from './request-id.middleware.js';

/**
 * The one error body this API returns. Shaped after RFC 9457 "problem details", with a `code`
 * added because a client branches on a name, not on a sentence.
 */
export interface ProblemDetails {
  /** A stable name from `ERROR_CODES`. Never renamed, so a client may depend on it. */
  code: ErrorCode;
  status: number;
  /** For the developer reading it. The text a person sees is chosen by the client, translated. */
  title: string;
  /** Safe extra fields: which field failed, how many seats are left. Never anything private. */
  details?: Record<string, unknown>;
  /** The same id as the `x-request-id` header and the log line. Quote it in a support ticket. */
  requestId: string;
}

/**
 * Turns everything thrown into that one shape.
 *
 * Three kinds arrive here:
 *
 *   DomainError     a rule said no. Its code and status are returned as they are.
 *   HttpException   Nest said no before our code ran — a 404 for an unknown route, a 400 from
 *                   a pipe. Mapped onto the nearest code.
 *   anything else   a bug. Logged in full with its stack, answered with INTERNAL and nothing
 *                   else: a stack trace in a response tells an attacker how the server is built.
 */
@Catch()
export class ProblemDetailsFilter implements ExceptionFilter {
  private readonly logger = new Logger('http');

  catch(exception: unknown, host: ArgumentsHost): void {
    const http = host.switchToHttp();
    const req = http.getRequest<Request>();
    const res = http.getResponse<Response>();
    const requestId = req.requestId ?? 'unknown';

    const problem = this.toProblem(exception, requestId);

    // Every log line carries the request id, so one failure is one search.
    const where = `${req.method} ${req.originalUrl}`;
    if (problem.status >= 500) {
      this.logger.error(
        `${requestId} ${where} ${problem.code}`,
        exception instanceof Error ? exception.stack : String(exception),
      );
      // Only 5xx: a 404 or a refused permission is the system working, and a reporting tool
      // full of those is one nobody reads. Silent until a DSN is configured (D41).
      reportError(exception, { requestId, method: req.method, route: req.route?.path ?? req.path });
    } else {
      this.logger.warn(`${requestId} ${where} ${problem.code} ${problem.title}`);
    }

    res.setHeader(REQUEST_ID_HEADER, requestId);

    // `Retry-After`, in seconds, whenever a refusal says when to come back (`D19`, `TP-93`).
    // The header is HTTP's own way of saying it and a browser's fetch wrapper, a client SDK and
    // Caddy all understand it; `details.retryAfterSeconds` is there for a form that wants to
    // count down. Set here rather than thrown from the rule, because a domain module does not
    // know what a header is.
    const retryAfter = retryAfterSecondsOf(problem);
    if (retryAfter !== undefined) res.setHeader('Retry-After', String(retryAfter));

    // RFC 9457's own media type. A client that reads the header can tell an error body from a
    // successful one without looking inside it, and the OpenAPI file can name it.
    res.type('application/problem+json');
    res.status(problem.status).json(problem);
  }

  private toProblem(exception: unknown, requestId: string): ProblemDetails {
    if (isDomainError(exception)) {
      const error = exception as DomainError;
      return {
        code: error.code,
        status: error.status,
        title: error.message,
        ...(error.details ? { details: { ...error.details } } : {}),
        requestId,
      };
    }

    if (exception instanceof HttpException) {
      const status = exception.getStatus();
      return { code: codeForStatus(status), status, title: exception.message, requestId };
    }

    // A bug. The caller is told nothing; the log has everything.
    return {
      code: 'INTERNAL',
      status: 500,
      title: 'Something went wrong on our side.',
      requestId,
    };
  }
}

/** Nest throws by status; our contract speaks in codes. One place does the translation. */
function codeForStatus(status: number): ErrorCode {
  switch (status) {
    case 400:
      return 'VALIDATION_FAILED';
    case 401:
      return 'UNAUTHENTICATED';
    case 403:
      return 'FORBIDDEN';
    case 404:
      return 'NOT_FOUND';
    case 409:
      return 'VERSION_CONFLICT';
    case 422:
      return 'VALIDATION_FAILED';
    case 429:
      return 'RATE_LIMITED';
    default:
      return status >= 500 ? 'INTERNAL' : 'VALIDATION_FAILED';
  }
}

/**
 * The `Retry-After` value a problem carries, if it carries one.
 *
 * Read off `details` rather than added to `DomainError`: the detail is already returned to the
 * caller and already documented as "safe extra fields", so a second channel for the same number
 * would be two things to keep in step.
 */
function retryAfterSecondsOf(problem: ProblemDetails): number | undefined {
  const seconds = problem.details?.['retryAfterSeconds'];

  return typeof seconds === 'number' && Number.isFinite(seconds) && seconds > 0
    ? Math.ceil(seconds)
    : undefined;
}
