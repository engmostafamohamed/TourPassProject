import { Global, Module } from '@nestjs/common';

import { ExpireSessionsJob } from './expire-sessions.job.js';
import { SessionService } from './session.service.js';

/**
 * Sessions, for every portal.
 *
 * Global because `SessionMiddleware` runs on every route and the sign-in features of three
 * portals all start and end sessions. The guards are not providers here: they are registered
 * once in `app.module.ts` so a decorated route is enforced wherever it is written, instead of
 * each controller having to remember `@UseGuards`.
 */
@Global()
@Module({
  // The sweep is a provider in both processes and only the worker runs it: `JobRunner` is what
  // subscribes a `@Job`, and only `WorkerModule` provides that (`D13`, TP-92).
  providers: [SessionService, ExpireSessionsJob],
  exports: [SessionService],
})
export class AuthModule {}
