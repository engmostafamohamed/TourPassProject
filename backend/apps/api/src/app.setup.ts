import type { INestApplication } from '@nestjs/common';

import { ProblemDetailsFilter } from './platform/http/index.js';

/**
 * The HTTP setup that is not in `AppModule`: the version prefix and the one error shape.
 *
 * It is a function rather than four lines in `main.ts` because an integration test has to apply
 * exactly what `main.ts` applies. An app booted a slightly different way is a slightly different
 * application, and a test of it proves slightly less than it appears to.
 *
 * That is not a theory here. `SessionMiddleware` is mounted at this prefix, and the defect it
 * carried from 2026-12-11 to 2026-12-15 — never reading a session, in any portal — **only
 * happens when the prefix is there**, because Express moves the matched mount path into
 * `req.baseUrl`. A test that called `app.init()` and skipped `setGlobalPrefix` would have passed
 * against the broken code and the fixed code alike (`TP-319`).
 */
export function configureHttp(app: INestApplication): void {
  // `/health` is not part of any portal's contract and is never versioned: a load balancer polls
  // the same path for the life of the service (INFRASTRUCTURE.md §3.2).
  app.setGlobalPrefix('api/v1', { exclude: ['health'] });
  app.useGlobalFilters(new ProblemDetailsFilter());
}
