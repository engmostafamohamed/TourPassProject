import { Module } from '@nestjs/common';

import { IdempotencyService } from './idempotency.service.js';

/** The one service, for any portal with an unsafe route to protect. */
@Module({
  providers: [IdempotencyService],
  exports: [IdempotencyService],
})
export class IdempotencyModule {}
