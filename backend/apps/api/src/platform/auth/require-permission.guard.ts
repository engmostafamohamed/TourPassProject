import {
  type CanActivate,
  type ExecutionContext,
  Injectable,
  SetMetadata,
  applyDecorators,
} from '@nestjs/common';
// Not `import type`: emitDecoratorMetadata writes this class into the constructor metadata,
// and Nest resolves the dependency from it at runtime. A type-only import erases it and the
// guard cannot be built.
// eslint-disable-next-line @typescript-eslint/consistent-type-imports
import { Reflector } from '@nestjs/core';
import { allows, DomainError, requirePermission } from '@tourpass/shared';
import type { Request } from 'express';

const PERMISSION_KEY = 'tourpass:permission';

/**
 * What a route needs, written on the route.
 *
 *     @RequirePermission('team.invite')
 *     @Post('invites')
 *     invite() {}
 *
 * The code is checked against the catalogue **when the module is built**, not when the route is
 * called: a typo stops the process, rather than becoming an endpoint that lets everyone through.
 *
 * Never `if (actor.roleCode === 'owner')`. A role name in a condition is policy spread across
 * the codebase, and the next role added has to find every one of them (D37).
 */
export const RequirePermission = (code: string): MethodDecorator & ClassDecorator => {
  // Throws here, at import time, if the catalogue does not hold it.
  const permission = requirePermission(code);
  return applyDecorators(SetMetadata(PERMISSION_KEY, permission));
};

/**
 * Refuses a request whose actor is not a staff member with enough level in the permission's
 * section.
 *
 * **This is not the whole check.** It answers "may this kind of person do this kind of thing",
 * not "may they do it to *this* row". Ownership and data scope are a second check, inside the
 * module that owns the rule — `bookings.refund` does not mean any booking.
 */
@Injectable()
export class RequirePermissionGuard implements CanActivate {
  constructor(private readonly reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    const permission = this.reflector.getAllAndOverride<ReturnType<typeof requirePermission> | undefined>(
      PERMISSION_KEY,
      [context.getHandler(), context.getClass()],
    );

    // A route that asks for nothing is open as far as this guard is concerned. Whether it
    // should have been is a review question, not something to guess at here.
    if (!permission) return true;

    const actor = context.switchToHttp().getRequest<Request>().actor;

    if (!actor || actor.kind === 'anonymous') {
      throw new DomainError('UNAUTHENTICATED', 'This needs you to be signed in.');
    }

    if (actor.kind !== 'staff') {
      // A customer or an agent reaching a staff route is told the same as a staff member who
      // may not: knowing a route exists is itself worth something to an attacker.
      throw new DomainError('FORBIDDEN', 'You do not have access to this.');
    }

    if (!allows(actor.levels, permission)) {
      throw new DomainError('FORBIDDEN', 'You do not have access to this.');
    }

    return true;
  }
}
