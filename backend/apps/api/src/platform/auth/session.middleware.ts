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

    const audience = audienceForPath(pathAsAsked(req));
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

/**
 * The path the browser actually asked for.
 *
 * **Not `req.path`.** Express mounts middleware with `app.use(mountPath, handler)` and strips
 * the matched mount from the URL, leaving it in `req.baseUrl`; Nest mounts this one at the
 * global prefix with a wildcard, which matches the whole route. So inside here `req.path` is
 * `/`, `req.baseUrl` is `/api/v1/client/auth/me`, and `audienceForPath('/')` is `undefined` —
 * which is "this path belongs to no portal", so no cookie is read and **every request looks
 * signed out**.
 *
 * That is how it behaved from the day `TP-95` landed until `TP-48` was built: nothing had ever
 * required a session, so nothing noticed. `portal-audience.spec.ts` passed throughout, because
 * it hands `audienceForPath` the full path by hand — the one thing the middleware never gets.
 *
 * `req.originalUrl` is the one Express never rewrites. The query string is cut off because a
 * path is what the portal is read from, and `?city=luxor` is not part of it.
 */
function pathAsAsked(req: Request): string {
  const [path] = req.originalUrl.split('?');
  return path ?? '/';
}
