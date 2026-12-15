import { createParamDecorator, type ExecutionContext } from '@nestjs/common';
import { DomainError } from '@tourpass/shared';
import type { Request } from 'express';

/**
 * The signed-in customer's id, as a controller argument.
 *
 *     @RequireActor('customer')
 *     @Get('me')
 *     me(@CustomerId() customerId: string) {}
 *
 * The id comes from the session the middleware resolved, never from the request — there is no
 * parameter here to put someone else's id into, which is the whole reason the decorator exists
 * rather than each controller reading `req.actor` and narrowing it.
 *
 * The guard is the real check. This throws anyway if the actor is not a customer, so a route
 * that forgets `@RequireActor` fails closed instead of handing the handler an `undefined` id
 * and letting it query for it.
 */
export const CustomerId = createParamDecorator((_data: unknown, context: ExecutionContext): string => {
  const { actor } = context.switchToHttp().getRequest<Request>();

  if (actor?.kind !== 'customer') {
    throw new DomainError('UNAUTHENTICATED', 'This needs a signed-in customer.');
  }

  return actor.id;
});
