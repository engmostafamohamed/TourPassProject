import type { NextFunction, Request, Response } from 'express';
import { describe, expect, it, vi } from 'vitest';

import { ANONYMOUS } from './current-actor.js';
import { SessionService } from './session.service.js';
import { SessionMiddleware } from './session.middleware.js';

/**
 * The middleware, against the request **as Express actually hands it over**.
 *
 * This file exists because of what it caught. `audienceForPath` was being given `req.path`,
 * which is relative to where the middleware is mounted — and Nest mounts this one at the global
 * prefix with a wildcard, so `req.path` is `/` and the whole route sits in `req.baseUrl`. Every
 * request therefore read no cookie and looked signed out, from the day `TP-95` landed until
 * `TP-48` needed a session.
 *
 * `portal-audience.spec.ts` passed throughout, because it calls `audienceForPath` with the full
 * path by hand. The lesson is in the shape of the fake below: a request is only useful as a test
 * double if it is wrong in the same places a real one is.
 */
function expressRequest(originalUrl: string): Request {
  const [, ...rest] = originalUrl.split('?');
  return {
    // Mounted at the global prefix, so Express leaves these two as follows and nothing else.
    path: '/',
    baseUrl: originalUrl.split('?')[0],
    url: rest.length > 0 ? `/?${rest.join('?')}` : '/',
    originalUrl,
    headers: {},
  } as unknown as Request;
}

function middlewareReading(actor = { kind: 'customer', id: 'c1' } as const) {
  const read = vi.fn().mockResolvedValue(actor);
  const sessions = { read } as unknown as SessionService;
  return { middleware: new SessionMiddleware(sessions), read };
}

const next: NextFunction = () => undefined;
const res = {} as Response;

describe('which session the middleware reads, from the path Express gives it', () => {
  it.each([
    ['/api/v1/client/auth/me', 'customer'],
    ['/api/v1/website/programmes', 'customer'],
    ['/api/v1/admin/bookings', 'staff'],
    ['/api/v1/agent/stats', 'agent'],
  ])('%s reads the %s session', async (url, audience) => {
    const { middleware, read } = middlewareReading();
    const req = expressRequest(url);

    await middleware.use(req, res, next);

    expect(read).toHaveBeenCalledWith(req, audience);
  });

  it('reads the path from originalUrl, not from req.path (TP-48)', async () => {
    // The whole defect in one assertion: `req.path` is `/` here, as it is in the running
    // application, and a middleware that trusted it would call nothing at all.
    const { middleware, read } = middlewareReading();
    const req = expressRequest('/api/v1/client/auth/me');

    expect(req.path).toBe('/');
    await middleware.use(req, res, next);

    expect(read).toHaveBeenCalledTimes(1);
  });

  it('ignores the query string when deciding the portal', async () => {
    const { middleware, read } = middlewareReading();

    await middleware.use(expressRequest('/api/v1/admin/bookings?city=luxor&page=2'), res, next);

    expect(read).toHaveBeenCalledWith(expect.anything(), 'staff');
  });

  it('reads nothing for a webhook or a path outside the portals', async () => {
    const { middleware, read } = middlewareReading();

    await middleware.use(expressRequest('/api/v1/webhooks/paymob'), res, next);
    await middleware.use(expressRequest('/health'), res, next);

    expect(read).not.toHaveBeenCalled();
  });
});

describe('what it puts on the request', () => {
  it('is the actor the session named', async () => {
    const { middleware } = middlewareReading();
    const req = expressRequest('/api/v1/client/auth/me');

    await middleware.use(req, res, next);

    expect(req.actor).toEqual({ kind: 'customer', id: 'c1' });
  });

  it('is anonymous, never undefined, on a path with no portal', async () => {
    const { middleware } = middlewareReading();
    const req = expressRequest('/health');

    await middleware.use(req, res, next);

    expect(req.actor).toBe(ANONYMOUS);
  });

  it('is anonymous when the database cannot be reached, and the request carries on', async () => {
    // A database that is down must not turn into "signed in", and must not turn into a 500 on a
    // route that does not need a session at all.
    const read = vi.fn().mockRejectedValue(new Error('connection refused'));
    const middleware = new SessionMiddleware({ read } as unknown as SessionService);
    const req = expressRequest('/api/v1/client/auth/me');
    const carriedOn = vi.fn();

    await middleware.use(req, res, carriedOn);

    expect(req.actor).toBe(ANONYMOUS);
    expect(carriedOn).toHaveBeenCalledOnce();
  });
});
