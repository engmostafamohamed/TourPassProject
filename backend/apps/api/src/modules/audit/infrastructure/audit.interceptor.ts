import { type CallHandler, type ExecutionContext, Injectable, type NestInterceptor } from '@nestjs/common';
import type { Request } from 'express';
import { tap, type Observable } from 'rxjs';

import { PrismaService } from '../../../platform/database/prisma.service.js';
import { PinoLogger } from '../../../platform/logger/pino.logger.js';
import { RecordAuditCommand } from '../application/commands/record-audit.command.js';

/**
 * Records every admin write, so that `UC-S02`'s *"every save is recorded"* does not depend on
 * forty controllers each remembering to.
 *
 * ## It is registered by the admin portal, not globally, and that is the design
 *
 * Registered globally it would record the website's and the client dashboard's writes too — a
 * booking, a password reset, a waitlist entry — which is not *"every admin write"* but *"every
 * request body anybody ever sent"*, in a table built to be kept for years. So `AuditModule`
 * provides it and the admin portal's own module is what applies it (`TP-54`). **Nothing applies
 * it today**, because `portals/admin-dashboard/` does not exist yet; the same position
 * `TP-370`'s state machines, `TP-99`'s lock and `TP-100`'s gateway were each in, and it is said
 * on the issue rather than counted as working.
 *
 * It refuses a non-staff actor anyway, as a fail-safe: if somebody does register it globally,
 * a customer's request body still never reaches the log.
 *
 * ## What it records, and what it deliberately cannot
 *
 * Who, what, which row, from which address, and the request body as the new state. It records
 * **nothing for `before`** — an interceptor runs outside the handler and has no idea what the row
 * looked like. A command that wants the old state records its own row with
 * `RecordAuditCommand`, which is also the only way to get a row inside the change's own
 * transaction (`D36`). So this is the net; a command's own call is the precise record.
 *
 * ## Only after it worked
 *
 * `tap`'s success branch, so a 4xx or a 5xx writes nothing. A refused write did not change
 * anything, and a log full of attempts is a log nobody can read for changes. The one place that
 * matters more than this is a sign-in, where a **failed** attempt is the interesting one — which
 * is why `AUDIT_SKIPPED_SEGMENTS` leaves the auth routes to `UC-S01`'s own command, inside the
 * transaction, where both outcomes are known and the password is never in reach.
 *
 * ## It never fails the request
 *
 * The write happens after the response is on its way, and it is outside the handler's
 * transaction — there is nothing left to roll back. An audit row that could not be written is
 * logged at `error` and the caller still gets the answer they earned. The alternative is a 500
 * for a change that already committed, which tells the caller the opposite of the truth.
 */
@Injectable()
export class AuditInterceptor implements NestInterceptor {
  constructor(
    private readonly record: RecordAuditCommand,
    private readonly prisma: PrismaService,
    private readonly logger: PinoLogger,
  ) {}

  intercept(context: ExecutionContext, next: CallHandler): Observable<unknown> {
    const request = context.switchToHttp().getRequest<Request>();

    if (!shouldAudit(request)) return next.handle();

    return next.handle().pipe(
      tap({
        next: () => {
          // Deliberately not awaited: the response is already on its way, and an audit row is
          // not worth holding it open for. Errors are caught inside `write`.
          void this.write(request);
        },
      }),
    );
  }

  private async write(request: Request): Promise<void> {
    const { actor } = request;
    if (actor.kind !== 'staff') return;

    const route = routeOf(request);

    try {
      await this.record.run(this.prisma, {
        actor: { type: 'staff', id: actor.id },
        action: `${route.entity}.${VERBS[request.method] ?? 'change'}`,
        entity: route.entity,
        entityId: route.id,
        after: request.body,
        ip: request.ip ?? null,
      });
    } catch (error) {
      this.logger.error(
        `Could not record ${request.method} ${request.originalUrl} in the audit log: ${messageOf(error)}`,
        stackOf(error),
        'Audit',
      );
    }
  }
}

/** The methods that change something. `GET` and `HEAD` are reads; `OPTIONS` is a browser asking. */
const WRITES: ReadonlySet<string> = new Set(['POST', 'PATCH', 'PUT', 'DELETE']);

/** The verb each method becomes in an action name. */
const VERBS: Readonly<Record<string, string>> = {
  POST: 'create',
  PATCH: 'update',
  PUT: 'replace',
  DELETE: 'delete',
};

/**
 * Routes this interceptor keeps away from, by their first path segment.
 *
 * `auth` and `sessions` hold the one body in the product that is a credential — a password, a
 * TOTP code, a reset code — and `redact` would mask the fields but the row would still be a
 * weaker record than the one `UC-S01` writes itself: a sign-in that **failed** is not a 2xx, so
 * this interceptor would never see the attempt that matters. Left out by name rather than
 * covered badly.
 */
export const AUDIT_SKIPPED_SEGMENTS: readonly string[] = ['auth', 'sessions'];

/** Whether this request is one to record at all. Exported so a spec can ask it directly. */
export function shouldAudit(request: Pick<Request, 'method' | 'path'>): boolean {
  if (!WRITES.has(request.method)) return false;

  return !AUDIT_SKIPPED_SEGMENTS.includes(segmentsOf(request.path)[0] ?? '');
}

/**
 * Which thing the route is about, from the path.
 *
 * The first segment, singularised crudely — `programmes` → `programme`, `bookings` → `booking`.
 * Crudely on purpose: a table of irregular plurals would be a second place to keep the route
 * names, and the entity here is a label for a reader, not a foreign key. The id is the next
 * segment when there is one, which is where every route in this API puts it
 * (`INFRASTRUCTURE.md` §6.5).
 */
export function routeOf(request: Pick<Request, 'path'>): { entity: string; id: string | null } {
  const segments = segmentsOf(request.path);
  const head = segments[0] ?? 'request';

  return {
    entity: (head.endsWith('s') ? head.slice(0, -1) : head).toLowerCase(),
    id: segments[1] ?? null,
  };
}

/**
 * The path's segments, with the global prefix and its version gone.
 *
 * Express puts a matched mount path in `req.baseUrl`, not in `req.path` — the fault that left
 * `SessionMiddleware` reading no session at all for four days (`TP-319`) — so this reads
 * `req.path`, which inside a controller is the route below the portal prefix. The filter also
 * drops anything that still looks like a prefix, so the same function is right whichever of the
 * two it is handed.
 */
function segmentsOf(path: string): string[] {
  return path
    .split('/')
    .filter((segment) => segment !== '' && segment !== 'api' && !/^v\d+$/u.test(segment))
    .filter((segment) => !PORTAL_SEGMENTS.has(segment));
}

/** The portal prefixes, so a path that still carries one is read the same way as one that does not. */
const PORTAL_SEGMENTS: ReadonlySet<string> = new Set(['website', 'client', 'agent', 'admin', 'webhooks']);

const messageOf = (error: unknown): string =>
  error instanceof Error ? error.message : JSON.stringify(error);

const stackOf = (error: unknown): string | undefined => (error instanceof Error ? error.stack : undefined);
