import type { CallHandler, ExecutionContext } from '@nestjs/common';
import type { Request } from 'express';
import { firstValueFrom, of, throwError } from 'rxjs';
import { describe, expect, it, vi } from 'vitest';

import type { Actor } from '../../../platform/auth/index.js';
import type { PrismaService } from '../../../platform/database/prisma.service.js';
import type { PinoLogger } from '../../../platform/logger/pino.logger.js';
import type { RecordAuditCommand } from '../application/commands/record-audit.command.js';
import { AUDIT_SKIPPED_SEGMENTS, AuditInterceptor, routeOf, shouldAudit } from './audit.interceptor.js';

const STAFF: Actor = {
  kind: 'staff',
  id: '0193f0a0-0000-7000-8000-000000000001',
  roleCode: 'ops',
  levels: {},
};

/**
 * A request shaped the way Express actually hands one over, which is the whole reason this spec
 * exists. `SessionMiddleware` read no session at all for four days because its spec handed
 * `audienceForPath` a full path by hand — the one thing the real middleware never gets
 * (`TP-319`). So `path` here is the route **below** the portal prefix, as a controller sees it.
 */
function requestOf(over: Partial<Request> = {}): Request {
  return {
    method: 'POST',
    path: '/bookings/TP-LUXA-7335/cancel',
    originalUrl: '/api/v1/admin/bookings/TP-LUXA-7335/cancel',
    body: { reason: 'The traveller asked.' },
    ip: '41.33.1.9',
    actor: STAFF,
    ...over,
  } as unknown as Request;
}

function run(
  request: Request,
  handler: CallHandler = { handle: () => of({ ok: true }) },
): { done: Promise<unknown>; run: ReturnType<typeof vi.fn>; error: ReturnType<typeof vi.fn> } {
  const record = vi.fn().mockResolvedValue(undefined);
  const error = vi.fn();
  const interceptor = new AuditInterceptor(
    { run: record } as unknown as RecordAuditCommand,
    {} as PrismaService,
    { error } as unknown as PinoLogger,
  );
  const context = {
    switchToHttp: () => ({ getRequest: () => request }),
  } as unknown as ExecutionContext;

  return { done: firstValueFrom(interceptor.intercept(context, handler)), run: record, error };
}

/** The write is deliberately not awaited, so a test has to let the microtasks drain. */
const settle = async (): Promise<void> => {
  await new Promise((resolve) => setImmediate(resolve));
};

/** The entry the interceptor asked `RecordAuditCommand` to write. */
function entryOf(record: ReturnType<typeof vi.fn>): unknown {
  const call = record.mock.calls[0];
  if (call === undefined) throw new Error('RecordAuditCommand.run was never called.');

  return call[1];
}

/** The arguments of the one log line the interceptor wrote. */
function errorCall(error: ReturnType<typeof vi.fn>): unknown[] {
  const call = error.mock.calls[0];
  if (call === undefined) throw new Error('No error was logged.');

  return call as unknown[];
}

describe('shouldAudit', () => {
  it.each(['POST', 'PATCH', 'PUT', 'DELETE'])('records a %s', (method) => {
    expect(shouldAudit({ method, path: '/programmes' } as Request)).toBe(true);
  });

  it.each(['GET', 'HEAD', 'OPTIONS'])('ignores a %s, because a read changes nothing', (method) => {
    expect(shouldAudit({ method, path: '/programmes' } as Request)).toBe(false);
  });

  it.each(AUDIT_SKIPPED_SEGMENTS)('leaves /%s to the command that owns it', (segment) => {
    expect(shouldAudit({ method: 'POST', path: `/${segment}/sign-in` } as Request)).toBe(false);
  });

  it('still skips an auth route that arrives with its portal prefix attached', () => {
    expect(shouldAudit({ method: 'POST', path: '/api/v1/admin/auth/sign-in' } as Request)).toBe(false);
  });
});

describe('routeOf', () => {
  it.each([
    ['/bookings/TP-LUXA-7335/cancel', 'booking', 'TP-LUXA-7335'],
    ['/programmes', 'programme', null],
    ['/programmes/luxaswan5', 'programme', 'luxaswan5'],
    ['/staff/0193f0a0-0000-7000-8000-000000000001', 'staff', '0193f0a0-0000-7000-8000-000000000001'],
    ['/settings', 'setting', null],
    ['/', 'request', null],
  ])('reads %s as %s/%s', (path, entity, id) => {
    expect(routeOf({ path } as Request)).toEqual({ entity, id });
  });

  it('reads the same route whether or not the prefix is still on it', () => {
    expect(routeOf({ path: '/api/v1/admin/bookings/TP-LUXA-7335' } as Request)).toEqual(
      routeOf({ path: '/bookings/TP-LUXA-7335' } as Request),
    );
  });
});

describe('AuditInterceptor', () => {
  it('records a staff write once the handler has answered', async () => {
    const { done, run: record } = run(requestOf());

    await done;
    await settle();

    expect(record).toHaveBeenCalledTimes(1);
    expect(entryOf(record)).toEqual({
      actor: { type: 'staff', id: STAFF.id },
      action: 'booking.create',
      entity: 'booking',
      entityId: 'TP-LUXA-7335',
      after: { reason: 'The traveller asked.' },
      ip: '41.33.1.9',
    });
  });

  it.each([
    ['PATCH', 'programme.update'],
    ['PUT', 'programme.replace'],
    ['DELETE', 'programme.delete'],
  ])('turns a %s into %s', async (method, action) => {
    const { done, run: record } = run(requestOf({ method, path: '/programmes/luxaswan5' }));

    await done;
    await settle();

    expect(entryOf(record)).toMatchObject({ action });
  });

  it('records nothing when the handler refused, because a refused write changed nothing', async () => {
    const { done, run: record } = run(requestOf(), {
      handle: () => throwError(() => new Error('DEPARTURE_FULL')),
    });

    await expect(done).rejects.toThrow('DEPARTURE_FULL');
    await settle();

    expect(record).not.toHaveBeenCalled();
  });

  // The fail-safe. The admin portal is what applies this (`TP-54`); if somebody ever registers it
  // globally, a customer's request body still must not reach a table kept for years.
  it.each<Actor>([
    { kind: 'customer', id: '0193f0a0-0000-7000-8000-000000000002' },
    { kind: 'agent', id: '0193f0a0-0000-7000-8000-000000000003' },
    { kind: 'anonymous' },
  ])('records nothing for a $kind', async (actor) => {
    const { done, run: record } = run(requestOf({ actor }));

    await done;
    await settle();

    expect(record).not.toHaveBeenCalled();
  });

  it('answers the caller even when the log could not be written', async () => {
    const record = vi.fn().mockRejectedValue(new Error('the disk is full'));
    const error = vi.fn();
    const interceptor = new AuditInterceptor(
      { run: record } as unknown as RecordAuditCommand,
      {} as PrismaService,
      { error } as unknown as PinoLogger,
    );
    const context = {
      switchToHttp: () => ({ getRequest: () => requestOf() }),
    } as unknown as ExecutionContext;

    await expect(
      firstValueFrom(interceptor.intercept(context, { handle: () => of({ ok: true }) })),
    ).resolves.toEqual({ ok: true });
    await settle();

    expect(error).toHaveBeenCalledTimes(1);
    // `PinoLogger.error` is Nest's `(message, stack, context)`, and a log line that puts the
    // context in the stack slot is a real defect this project has already shipped once (`TP-92`).
    expect(errorCall(error)[0]).toContain('the disk is full');
    expect(errorCall(error)[2]).toBe('Audit');
  });
});
