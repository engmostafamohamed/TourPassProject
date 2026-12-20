import { applyDecorators, SetMetadata, UseInterceptors } from '@nestjs/common';
import { ApiHeader } from '@nestjs/swagger';

import { IDEMPOTENCY_KEY_MAX, IDEMPOTENCY_KEY_MIN } from './idempotency-key.js';
import { IDEMPOTENCY_SCOPE, IdempotencyInterceptor } from './idempotency.interceptor.js';

/**
 * This route runs once, however many times the request arrives.
 *
 * Three things in one decorator, because all three are the same decision and leaving any of them
 * out is a silent failure:
 *
 *   the interceptor, which does the work;
 *   the scope, so two features cannot collide on the same key;
 *   the `Idempotency-Key` header **in the contract**, so a client is told to send it. Without
 *   this last one the route refuses every caller who read the documentation.
 *
 * The scope is spelled out rather than derived from the route. A path is renamed; a scope is a
 * promise to clients that a key they sent yesterday still means the same operation.
 *
 * @example
 *   \@Post()
 *   \@Idempotent('website.bookings.create')
 */
export function Idempotent(scope: string): MethodDecorator {
  return applyDecorators(
    SetMetadata(IDEMPOTENCY_SCOPE, scope),
    UseInterceptors(IdempotencyInterceptor),
    ApiHeader({
      name: 'Idempotency-Key',
      required: true,
      description:
        `A value the client makes once per attempt and reuses on every retry of it, ` +
        `${String(IDEMPOTENCY_KEY_MIN)} to ${String(IDEMPOTENCY_KEY_MAX)} characters. ` +
        `Pressing the button twice sends the same key, and the second press returns the first ` +
        `answer rather than doing the work again. The same key with a different body is refused ` +
        `with 422; a repeat that arrives while the first is still running gets 409.`,
      example: '0f8c3a2e-7b1d-4a9f-8c6e-2d5a1b3c4d5e',
    }),
  );
}
