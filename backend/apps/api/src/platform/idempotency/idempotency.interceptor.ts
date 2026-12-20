import { type CallHandler, type ExecutionContext, Injectable, type NestInterceptor } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import type { Request } from 'express';
import { lastValueFrom, from, type Observable } from 'rxjs';

import { idempotencyKeyFrom } from './idempotency-key.js';
import { IdempotencyService } from './idempotency.service.js';

/**
 * Where `@Idempotent(scope)` leaves the scope for this interceptor to read.
 *
 * Declared here, beside the `Reflector` call that reads it, and imported by the decorator —
 * rather than the other way round. The decorator already has to import the interceptor to apply
 * it, so putting the key there as well makes the two files import each other, which
 * `.dependency-cruiser.cjs` refuses outright.
 */
export const IDEMPOTENCY_SCOPE = 'tp:idempotency-scope';

/**
 * Runs an `@Idempotent()` handler through `IdempotencyService`.
 *
 * `TP-41` built the service and called it by hand from `BookingsController`, with the header
 * rule written out in the controller. `TP-93` is the issue that makes it a decorator, which
 * matters for a reason beyond tidiness: the next unsafe route is a **payment**, and a rule that
 * has to be remembered per controller is one a controller will be written without.
 *
 * The handler is wrapped rather than guarded. An interceptor is the only place in Nest that can
 * *replace* the result — a guard can refuse and a filter can reshape an error, but neither can
 * answer with the response of a request that finished five minutes ago.
 */
@Injectable()
export class IdempotencyInterceptor implements NestInterceptor {
  constructor(
    private readonly reflector: Reflector,
    private readonly idempotency: IdempotencyService,
  ) {}

  intercept(context: ExecutionContext, next: CallHandler): Observable<unknown> {
    const scope = this.reflector.get<string | undefined>(IDEMPOTENCY_SCOPE, context.getHandler());

    // Only what asked for it. The interceptor is applied by the decorator, so this is a guard
    // against the decorator being added to a class instead of a method.
    if (scope === undefined) return next.handle();

    const req = context.switchToHttp().getRequest<Request>();
    const key = idempotencyKeyFrom(req.headers['idempotency-key'] as string | undefined);

    // The body as it arrived, which is what the hash is taken of. Not the validated DTO: two
    // requests that parse to the same thing *are* the same request, and `stableJson` already
    // sorts keys so field order does not matter.
    return from(this.idempotency.once(scope, key, req.body, () => lastValueFrom(next.handle())));
  }
}
