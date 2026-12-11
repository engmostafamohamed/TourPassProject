import { Injectable, Logger, type NestMiddleware } from '@nestjs/common';
import type { NextFunction, Request, Response } from 'express';

import { ANONYMOUS } from './current-actor.js';
import { audienceForPath } from './portal-audience.js';
import { SessionService } from './session.service.js';

/**
 * Puts the actor on every request, before any guard asks who it is.
 *
 * Middleware, not a guard, because this answers "who is this" — which is context — and not "may
 * they" — which is a decision. Running first also means `req.actor` is never `undefined`: a
 * request with no cookie, an expired one or a revoked one is anonymous, and the guard that cares
 * is the one that refuses it. Nothing here throws.
 */
@Injectable()
export class SessionMiddleware implements NestMiddleware {
  private readonly logger = new Logger('session');

  constructor(private readonly sessions: SessionService) {}

  async use(req: Request, res: Response, next: NextFunction): Promise<void> {
    req.actor = ANONYMOUS;

    const audience = audienceForPath(req.path);
    if (audience) {
      try {
        req.actor = await this.sessions.read(req, audience);
      } catch (error) {
        // The database being unreachable must not turn into "signed in". It is already logged
        // by the request's own error path if the route needs a session; here it is a warning and
        // the request carries on as anonymous.
        this.logger.warn(
          `Could not read the ${audience} session: ${error instanceof Error ? error.message : String(error)}`,
        );
      }
    }

    next();
  }
}
