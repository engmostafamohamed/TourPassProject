import { Injectable } from '@nestjs/common';
import { DomainError } from '@tourpass/shared';
import { createHash } from 'node:crypto';

import { PrismaService } from '../database/prisma.service.js';

/**
 * Runs a request once, however many times it arrives.
 *
 * `UC-B01`: *"Given I press Pay twice, then only one booking is created (`Idempotency-Key`)."*
 * A visitor on a slow connection presses the button again, or a phone retries the request when
 * the screen wakes — and the second one must return the first one's answer, not take another
 * seat and another deposit.
 *
 * **The primary key is the lock.** The row is inserted *before* the work runs, so a second
 * request with the same key cannot start: its insert hits the unique index. That is the whole
 * mechanism, and it needs no advisory lock and no `SELECT … FOR UPDATE` — the key itself is the
 * thing being contended for.
 *
 * Three answers to a repeat:
 *
 *   - the first one finished → its stored response, again;
 *   - the first one is still running → `409`, try again in a moment;
 *   - the same key with a **different body** → `422`. Returning the first answer would be
 *     answering a question nobody asked, and running the second would make the key meaningless.
 *
 * `TP-93` made it the `@Idempotent(scope)` decorator, so a controller no longer calls this by
 * hand or writes the header rule out for itself. **The sweep that empties the table is still
 * `TP-92`'s** — nothing in this repository runs a job yet — but nothing here waits for it: a key
 * clears its own expired row on the way in, so the only thing a sweep buys is a smaller table.
 */
@Injectable()
export class IdempotencyService {
  constructor(private readonly prisma: PrismaService) {}

  /** How long a key is honoured. Long enough for a retry, short enough not to be a cache. */
  private static readonly TTL_HOURS = 24;

  async once<T>(scope: string, key: string, body: unknown, work: () => Promise<T>): Promise<T> {
    const idemKey = `${scope}:${key}`;
    const requestHash = hashOf(body);
    const expiresAt = new Date(Date.now() + IdempotencyService.TTL_HOURS * 3_600_000);

    // **Make `TTL_HOURS` mean something** (`TP-93`). Until this, `expiresAt` was written and
    // never read: the only thing that was ever going to remove a row is a sweep `TP-92` has not
    // built, so a key was honoured forever and the twenty-four hours were decoration. Clearing
    // this key's own expired row here is what turns the window into a rule, and it costs one
    // bounded delete on a path that is already taking seats and writing a booking.
    await this.prisma.idempotencyKey.deleteMany({
      where: { idemKey, expiresAt: { lte: new Date() } },
    });

    try {
      await this.prisma.idempotencyKey.create({
        data: { idemKey, scope, requestHash, expiresAt },
      });
    } catch (error) {
      if (!isDuplicateKey(error)) throw error;

      return this.replay<T>(scope, key, requestHash);
    }

    const result = await work();

    await this.prisma.idempotencyKey.update({
      where: { idemKey },
      data: { response: result as object },
    });

    return result;
  }

  /** What to say to a request whose key has been seen before. */
  /**
   * Deletes every key whose window has closed.
   *
   * The sweep `TP-93` deferred to `TP-92`. Like the others it is tidiness and not correctness:
   * `once()` already clears the one key it is about before inserting, so an expired row has
   * never been honoured. What this removes is the rest of them — every key for a request nobody
   * ever retried, which is almost all of them.
   */
  async deleteExpired(now: Date = new Date()): Promise<number> {
    const { count } = await this.prisma.idempotencyKey.deleteMany({
      where: { expiresAt: { lte: now } },
    });
    return count;
  }

  private async replay<T>(scope: string, key: string, requestHash: string): Promise<T> {
    const stored = await this.prisma.idempotencyKey.findUnique({
      where: { idemKey: `${scope}:${key}` },
      select: { requestHash: true, response: true, expiresAt: true },
    });

    // Gone between the failed insert and this read: its expiry job collected it. Treating that
    // as "try again" is right — a key that no longer exists cannot be replayed, and the caller
    // retrying will insert it cleanly.
    if (!stored) {
      throw new DomainError('VERSION_CONFLICT', 'That request is still being processed.', { key });
    }

    // Expired between the delete above and this read, which is a race and not an expiry. "Still
    // being processed" is the honest answer: another request has just taken this key.
    if (stored.expiresAt.getTime() <= Date.now()) {
      throw new DomainError('VERSION_CONFLICT', 'That request is still being processed.', { key });
    }

    if (stored.requestHash !== requestHash) {
      throw new DomainError('VALIDATION_FAILED', 'That idempotency key was used for a different request.', {
        key,
      });
    }

    if (stored.response === null) {
      throw new DomainError('VERSION_CONFLICT', 'That request is still being processed.', { key });
    }

    return stored.response as T;
  }
}

/**
 * A stable fingerprint of the request.
 *
 * Keys are sorted before hashing, so the same booking sent with its fields in another order is
 * the same request. The value never leaves the server and nothing is read back out of it, so
 * SHA-256 here is a fingerprint and not a secret.
 */
function hashOf(body: unknown): string {
  return createHash('sha256').update(stableJson(body)).digest('hex');
}

function stableJson(value: unknown): string {
  if (value === null || typeof value !== 'object') return JSON.stringify(value) ?? 'null';
  if (Array.isArray(value)) return `[${value.map(stableJson).join(',')}]`;

  const entries = Object.entries(value as Record<string, unknown>)
    .filter(([, inner]) => inner !== undefined)
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([name, inner]) => `${JSON.stringify(name)}:${stableJson(inner)}`);

  return `{${entries.join(',')}}`;
}

/** A unique violation, as Prisma 7 reports one through the driver adapter. */
function isDuplicateKey(error: unknown): boolean {
  return (error as { code?: string }).code === 'P2002';
}
