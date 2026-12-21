import { describe, expect, it, vi } from 'vitest';

import type { PrismaTransaction } from '../database/transaction.js';
import type { PgBossService } from '../jobs/pg-boss.service.js';
import { EventBus } from './event-bus.js';

/**
 * One rule, and it is the whole module: an event is enqueued **inside the transaction that
 * caused it** (`D2`). A publish that cannot be called without a transaction cannot be the
 * fire-and-forget call somebody adds in a hurry.
 */
describe('TP-92: EventBus', () => {
  it('sends on the queue named after the event, through the caller’s transaction', async () => {
    const sendInTransaction = vi.fn().mockResolvedValue(undefined);
    const bus = new EventBus({ sendInTransaction } as unknown as PgBossService);
    const tx = { marker: 'tx' } as unknown as PrismaTransaction;

    await bus.publish(tx, 'BookingConfirmed', {
      bookingId: 'b1',
      reference: 'TP-EG11-3201',
      customerId: 'c1',
    });

    expect(sendInTransaction).toHaveBeenCalledWith(tx, 'event.BookingConfirmed', {
      bookingId: 'b1',
      reference: 'TP-EG11-3201',
      customerId: 'c1',
    });
  });
});
