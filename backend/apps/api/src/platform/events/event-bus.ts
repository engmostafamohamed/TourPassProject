import { Injectable } from '@nestjs/common';
import { type DomainEventName, type DomainEventPayloads, eventQueue } from '@tourpass/shared';

import type { PrismaTransaction } from '../database/transaction.js';
import { PgBossService } from '../jobs/pg-boss.service.js';

/**
 * Publishing an event, inside the transaction that caused it.
 *
 * This is the guarantee `D2` bought by putting the queue in the database, and the whole reason
 * `publish` takes a transaction it cannot be called without: an event that is sent before the
 * commit can describe a booking that never existed, and one sent after it can be lost by a
 * process that dies in between. Here there is no in-between — the job row is written by the same
 * transaction, so it commits with the booking or disappears with it.
 *
 * **Publishing is not calling.** A handler runs later, in the worker, possibly twice, possibly
 * after the thing it describes has changed again. A caller who needs an answer, or needs the
 * work to have happened before it replies, is a caller who should be doing the work itself.
 */
@Injectable()
export class EventBus {
  constructor(private readonly jobs: PgBossService) {}

  async publish<N extends DomainEventName>(
    tx: PrismaTransaction,
    name: N,
    payload: DomainEventPayloads[N],
  ): Promise<void> {
    await this.jobs.sendInTransaction(tx, eventQueue(name), payload);
  }
}
