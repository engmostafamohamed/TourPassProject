import { type ExecutionContext, Injectable } from '@nestjs/common';
import { ThrottlerGuard, type ThrottlerLimitDetail } from '@nestjs/throttler';
import { DomainError } from '@tourpass/shared';

/**
 * `ThrottlerGuard`, refusing in this API's own words.
 *
 * Nest's own guard throws `ThrottlerException`, which arrives at `ProblemDetailsFilter` as a
 * plain 429 with the message "ThrottlerException: Too many requests". The filter does map 429
 * onto `RATE_LIMITED`, so the code would be right — but there would be **no `Retry-After` and no
 * `details.retryAfterSeconds`**, and a form told only "too many" can say nothing better than
 * "try again later". `D19` asks for the number because a customer who waits thirty seconds and
 * is refused again reads that as broken rather than locked.
 *
 * The one override below is the whole class. Everything else — the counting, the tracker, the
 * window — is `@nestjs/throttler`'s.
 */
@Injectable()
export class IpRateLimitGuard extends ThrottlerGuard {
  protected override throwThrottlingException(
    _context: ExecutionContext,
    detail: ThrottlerLimitDetail,
  ): Promise<void> {
    // Milliseconds from the library, seconds in the header — and never zero, which reads as
    // "try again now".
    const retryAfterSeconds = Math.max(1, Math.ceil(detail.timeToBlockExpire));

    throw new DomainError('RATE_LIMITED', 'Too many attempts from this network.', {
      retryAfterSeconds,
    });
  }
}
