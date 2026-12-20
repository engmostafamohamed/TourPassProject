import { Injectable } from '@nestjs/common';
import { DomainError } from '@tourpass/shared';
import { createHash } from 'node:crypto';

import { PrismaService } from '../../../platform/database/prisma.service.js';
import { SIGN_IN_LIMITS, lockStateFrom } from '../domain/sign-in-window.js';

/**
 * Counting wrong passwords, per email address, in PostgreSQL (`D19`).
 *
 * **Why a table and not the process's memory.** An in-process counter is right while one
 * instance runs and silently wrong the moment a second starts — which is the exact failure the
 * decision was opened to prevent. The usual objection, that a counter table puts a write on the
 * hot path, is true of general API rate limiting and false of sign-in: a person signs in a few
 * times a day, not a few times a second.
 *
 * **Why the address and not the IP.** The address is in the request body, so Cloudflare cannot
 * see it; the IP it can, and that layer is its (`D19`). The two are separate limits because they
 * answer different attacks: one password tried against many addresses, and many passwords tried
 * against one.
 */
@Injectable()
export class SignInAttemptsService {
  constructor(private readonly prisma: PrismaService) {}

  /**
   * Refuses when this address has used up its attempts.
   *
   * Called **before** anything is recorded, which is what makes `D19`'s window fixed rather than
   * growing: an attempt that is refused is never counted, so hammering the form does not push
   * the release further away.
   */
  async guard(email: string, now: Date = new Date()): Promise<void> {
    const since = new Date(now.getTime() - SIGN_IN_LIMITS.windowMinutes * 60_000);

    const failures = await this.prisma.signInAttempt.findMany({
      where: { emailHash: fingerprintOf(email), createdAt: { gt: since } },
      select: { createdAt: true },
      // One more than the limit is all the arithmetic needs, and it bounds the read however many
      // attempts an attacker has made.
      take: SIGN_IN_LIMITS.maxFailures + 1,
      orderBy: { createdAt: 'asc' },
    });

    const state = lockStateFrom(
      failures.map((attempt) => attempt.createdAt),
      now,
    );

    if (!state.locked) return;

    throw new DomainError('RATE_LIMITED', 'Too many sign-in attempts for that address.', {
      // The filter turns this into the `Retry-After` header, and a form can say *how long*.
      // Without it the only honest message is "try again later", which a customer who waits
      // thirty seconds and is refused again reads as broken rather than locked.
      retryAfterSeconds: state.retryAfterSeconds,
    });
  }

  /** Records one wrong answer. */
  async recordFailure(email: string): Promise<void> {
    await this.prisma.signInAttempt.create({ data: { emailHash: fingerprintOf(email) } });
  }

  /**
   * Clears the counter, which `D19` says happens the moment a sign-in succeeds.
   *
   * This is also the only housekeeping the table gets until `TP-92` brings pg-boss and its
   * sweep: a row outside the window is already ignored by `lockStateFrom`, so **nothing about
   * the limit depends on a row ever being deleted** — the sweep is tidiness, not correctness.
   */
  async clear(email: string): Promise<void> {
    await this.prisma.signInAttempt.deleteMany({ where: { emailHash: fingerprintOf(email) } });
  }
}

/**
 * The address, as the table holds it.
 *
 * SHA-256 of the normalised address. Not a secret and not reversed anywhere — the lookup hashes
 * the address it is asked about — so this is a fingerprint, the same use the idempotency service
 * makes of a request body.
 */
function fingerprintOf(email: string): string {
  return createHash('sha256').update(email).digest('hex');
}
