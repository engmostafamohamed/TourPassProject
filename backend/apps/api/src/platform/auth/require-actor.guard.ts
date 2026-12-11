import {
  type CanActivate,
  type ExecutionContext,
  Injectable,
  SetMetadata,
  applyDecorators,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { DomainError } from '@tourpass/shared';
import type { Request } from 'express';

import type { ActorKind } from './current-actor.js';

const ACTOR_KIND_KEY = 'tourpass:actor-kind';

/**
 * What kind of person a route needs, written on the route.
 *
 *     @RequireActor('customer')
 *     @Get('bookings')
 *     myBookings() {}
 *
 * This is the whole check for the customer and agent portals, which have no permission grid —
 * a customer either is signed in or is not. Staff routes use `@RequirePermission` instead, which
 * already implies staff.
 *
 * It says nothing about *whose* rows: that a customer may read a booking is this guard's answer,
 * that they may read **this** booking is the booking module's.
 */
export const RequireActor = (...kinds: ActorKind[]): MethodDecorator & ClassDecorator =>
  applyDecorators(SetMetadata(ACTOR_KIND_KEY, kinds));

/** Refuses a request whose actor is not one of the kinds the route asked for. */
@Injectable()
export class RequireActorGuard implements CanActivate {
  constructor(private readonly reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    const kinds = this.reflector.getAllAndOverride<ActorKind[] | undefined>(ACTOR_KIND_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);
    if (!kinds || kinds.length === 0) return true;

    const { actor } = context.switchToHttp().getRequest<Request>();

    if (!actor || actor.kind === 'anonymous') {
      throw new DomainError('UNAUTHENTICATED', 'This needs you to be signed in.');
    }
    if (!kinds.includes(actor.kind)) {
      // The same message as "not signed in enough" on purpose: a customer probing an agent
      // route learns nothing about who the route is for.
      throw new DomainError('FORBIDDEN', 'You do not have access to this.');
    }

    return true;
  }
}
