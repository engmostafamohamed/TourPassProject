import { Module } from '@nestjs/common';

import { ExpireIdempotencyKeysJob } from './expire-idempotency-keys.job.js';
import { IdempotencyInterceptor } from './idempotency.interceptor.js';
import { IdempotencyService } from './idempotency.service.js';

/**
 * For any portal with an unsafe route to protect: put `@Idempotent(scope)` on the handler.
 *
 * The interceptor is a provider here rather than a global one. `UseInterceptors` in the decorator
 * asks Nest to build it, and Nest builds it in the module that holds the controller — so a portal
 * that uses `@Idempotent` has to import this module, and one that forgets fails to start rather
 * than running the route unprotected.
 */
@Module({
  providers: [IdempotencyService, IdempotencyInterceptor, ExpireIdempotencyKeysJob],
  exports: [IdempotencyService, IdempotencyInterceptor],
})
export class IdempotencyModule {}
