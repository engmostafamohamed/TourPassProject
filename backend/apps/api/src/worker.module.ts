import { Module } from '@nestjs/common';

import { CustomersModule } from './modules/customers/customers.module.js';
import { AuthModule } from './platform/auth/index.js';
import { ConfigModule } from './platform/config/index.js';
import { DatabaseModule } from './platform/database/index.js';
import { EventsModule } from './platform/events/index.js';
import { IdempotencyModule } from './platform/idempotency/index.js';
import { JobConsumerModule, JobsModule } from './platform/jobs/index.js';
import { LoggerModule } from './platform/logger/index.js';

/**
 * The worker's module graph: the same domain modules as the API, without the HTTP layer.
 *
 * **`JobConsumerModule` is what makes this a worker.** It provides `JobRunner`, which walks this
 * graph for `@Job` methods and subscribes each one; `AppModule` does not import it, so the API
 * holds the same decorated methods and runs none of them. The split is one import in one file
 * rather than a flag read in the middle of a service.
 *
 * Every module listed below is here because it owns a job. A module with no `@Job` in it has no
 * reason to be built twice, and adding one "in case" is how a worker ends up holding a graph
 * nobody can account for — so the list is the answer to "what runs in the background".
 */
@Module({
  imports: [
    ConfigModule,
    LoggerModule,
    DatabaseModule,
    JobsModule,
    EventsModule,
    JobConsumerModule,

    // The three sweeps, each provided by the module that owns the table it empties.
    AuthModule, // expire-sessions (D13)
    IdempotencyModule, // expire-idempotency-keys (TP-93)
    CustomersModule, // expire-sign-in-attempts (D19)
  ],
})
export class WorkerModule {}
