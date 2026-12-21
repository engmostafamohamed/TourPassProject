import { Module } from '@nestjs/common';

import { JobsModule } from '../jobs/jobs.module.js';
import { EventBus } from './event-bus.js';

/**
 * Publishing cross-module events.
 *
 * Thin on purpose: an event is a job on a queue named after it, so everything about retries,
 * backoff and the dead letter is already `JobsModule`'s. What this module adds is a publish that
 * cannot be called outside a transaction, and a name a reader recognises.
 */
@Module({
  imports: [JobsModule],
  providers: [EventBus],
  exports: [EventBus],
})
export class EventsModule {}
