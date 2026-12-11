import { randomUUID } from 'node:crypto';

import { Injectable, type NestMiddleware } from '@nestjs/common';
import type { NextFunction, Request, Response } from 'express';

import { withRequestId } from '../logger/request-context.js';

/** The header a caller may send, and the one every reply carries back. */
export const REQUEST_ID_HEADER = 'x-request-id';

declare module 'express' {
  interface Request {
    /** Set by this middleware before anything else runs, so it is always there. */
    requestId: string;
  }
}

/**
 * Gives every request an id, and returns it on the response.
 *
 * It is what ties a line in a log, an entry in Sentry and a customer saying "it failed at
 * half past two" to the same request. Without it, a failure in a system with a web process and
 * a worker is a search through two sets of logs hoping the timestamps line up.
 *
 * A caller may send their own — a gateway or a frontend that already has one for the page — and
 * it is used so the trace survives the hop. It is treated as a label, never as data: it is
 * length-capped and stripped of anything but safe characters before it reaches a log line.
 */
@Injectable()
export class RequestIdMiddleware implements NestMiddleware {
  use(req: Request, res: Response, next: NextFunction): void {
    req.requestId = sanitize(req.header(REQUEST_ID_HEADER)) ?? randomUUID();
    res.setHeader(REQUEST_ID_HEADER, req.requestId);

    // Everything downstream runs inside the store, so a log line written five awaits deep still
    // knows which request it belongs to without anyone passing the id along (D41).
    withRequestId(req.requestId, next);
  }
}

/** A caller-supplied id is untrusted input: anything but these characters is not an id. */
function sanitize(value: string | undefined): string | undefined {
  if (!value) return undefined;
  const clean = value.trim().slice(0, 64);
  return /^[A-Za-z0-9._-]+$/.test(clean) ? clean : undefined;
}
