import { Controller, Get, Module } from '@nestjs/common';
import { APP_GUARD, NestFactory } from '@nestjs/core';
import type { NestExpressApplication } from '@nestjs/platform-express';
import type { NextFunction, Request, Response } from 'express';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';

import { ConfigService } from '../config/config.service.js';
import { PrismaService } from '../database/prisma.service.js';
import { ProblemDetailsFilter } from '../http/problem-details.filter.js';
import { RequireActor, RequireActorGuard } from './require-actor.guard.js';
import { RequirePermission, RequirePermissionGuard } from './require-permission.guard.js';
import { cookieName, hashSessionToken } from './session-cookie.js';
import { SessionMiddleware } from './session.middleware.js';
import { SessionService } from './session.service.js';

/**
 * The whole chain, over real HTTP: a cookie arrives, the middleware turns it into an actor, and
 * the guard the route declared decides. Each piece is unit-tested on its own; what this proves is
 * that they are wired in the right order and that the refusal comes back as a problem document.
 *
 * The database is faked. What is under test is the wiring, not PostgreSQL.
 */

const STAFF_TOKEN = 'staff-token';
const CUSTOMER_TOKEN = 'customer-token';

/**
 * A support member: `team` at level 2, `settings` at level 1.
 *
 * The codes are real ones from the catalogue, because `@RequirePermission` checks them when this
 * file is imported — an invented code fails the suite at load, which is the point of it.
 */
const SUPPORT_GRANTS = [
  { permissionCode: 'team.view', level: 'view' as const },
  { permissionCode: 'team.invite', level: 'edit' as const },
  { permissionCode: 'settings.view', level: 'view' as const },
];

const prisma = {
  staffSession: {
    findUnique: vi.fn(({ where }: { where: { tokenHash: string } }) =>
      Promise.resolve(
        where.tokenHash === hashSessionToken(STAFF_TOKEN)
          ? {
              staffId: 's1',
              expiresAt: new Date(Date.now() + 60_000),
              revokedAt: null,
              staff: { status: 'active', role: { code: 'support', permissions: SUPPORT_GRANTS } },
            }
          : null,
      ),
    ),
  },
  customerSession: {
    findUnique: vi.fn(({ where }: { where: { tokenHash: string } }) =>
      Promise.resolve(
        where.tokenHash === hashSessionToken(CUSTOMER_TOKEN)
          ? { customerId: 'c1', expiresAt: new Date(Date.now() + 60_000), revokedAt: null }
          : null,
      ),
    ),
  },
};

@Controller('admin')
class AdminController {
  @Get('team')
  @RequirePermission('team.invite')
  invite(): { ok: true } {
    return { ok: true };
  }

  @Get('settings')
  @RequirePermission('settings.edit')
  editSettings(): { ok: true } {
    return { ok: true };
  }
}

@Controller('client/bookings')
class ClientBookingsController {
  @Get('mine')
  @RequireActor('customer')
  mine(): { ok: true } {
    return { ok: true };
  }
}

@Controller('website/programmes')
class WebsiteProgrammesController {
  @Get()
  list(): { ok: true } {
    return { ok: true };
  }
}

@Module({
  controllers: [AdminController, ClientBookingsController, WebsiteProgrammesController],
  providers: [
    SessionService,
    // The real SessionService, given a fake client and a development config. Overriding by the
    // same class tokens Nest resolves means the service under test is untouched.
    { provide: PrismaService, useValue: prisma },
    { provide: ConfigService, useValue: { isProduction: false } },
    { provide: APP_GUARD, useClass: RequireActorGuard },
    { provide: APP_GUARD, useClass: RequirePermissionGuard },
  ],
})
class TestModule {}

let app: NestExpressApplication;
let origin: string;

beforeAll(async () => {
  app = await NestFactory.create<NestExpressApplication>(TestModule, { logger: false });
  app.setGlobalPrefix('api/v1');
  app.useGlobalFilters(new ProblemDetailsFilter());

  // `app.module.ts` registers this through `configure()`; here it is applied directly, so the
  // test does not depend on the whole application graph to exercise one middleware.
  const session = new SessionMiddleware(app.get(SessionService));
  app.use((req: Request, res: Response, next: NextFunction) => {
    void session.use(req, res, next);
  });

  await app.listen(0);
  origin = await app.getUrl();
}, 30_000);

afterAll(async () => {
  await app?.close();
});

const get = (path: string, cookie?: string) =>
  fetch(`${origin}/api/v1${path}`, cookie ? { headers: { cookie } } : undefined);

const staffCookie = `${cookieName('staff')}=${STAFF_TOKEN}`;
const customerCookie = `${cookieName('customer')}=${CUSTOMER_TOKEN}`;

describe('a staff route', () => {
  it('lets a staff member through when their level reaches the permission', async () => {
    const res = await get('/admin/team', staffCookie);
    expect(res.status).toBe(200);
    await expect(res.json()).resolves.toEqual({ ok: true });
  });

  it('refuses the same staff member a permission above their level', async () => {
    // `settings.edit` needs level 3; they hold 1 in `settings`. Same section, still refused.
    const res = await get('/admin/settings', staffCookie);
    expect(res.status).toBe(403);

    const body = (await res.json()) as { code: string; title: string };
    expect(res.headers.get('content-type')).toContain('application/problem+json');
    expect(body.code).toBe('FORBIDDEN');
  });

  it('refuses a request with no cookie as unauthenticated', async () => {
    const res = await get('/admin/team');
    expect(res.status).toBe(401);
    await expect(res.json()).resolves.toMatchObject({ code: 'UNAUTHENTICATED' });
  });

  it('refuses a customer cookie, and says no more than it says to a stranger', async () => {
    const res = await get('/admin/team', customerCookie);
    expect(res.status).toBe(401);
    // The refusal must not confirm what the route is for or who holds it.
    const body = (await res.json()) as { title: string };
    expect(body.title).not.toMatch(/staff|role|support/i);
  });
});

describe('a customer route', () => {
  it('lets a signed-in customer through', async () => {
    const res = await get('/client/bookings/mine', customerCookie);
    expect(res.status).toBe(200);
  });

  it('does not read a staff cookie on the client portal', async () => {
    // The audience comes from the path: `/client` reads `tp_customer` and nothing else.
    const res = await get('/client/bookings/mine', staffCookie);
    expect(res.status).toBe(401);
  });
});

describe('a route that asks for nothing', () => {
  it('is open, signed in or not', async () => {
    await expect(get('/website/programmes').then((r) => r.status)).resolves.toBe(200);
    await expect(get('/website/programmes', customerCookie).then((r) => r.status)).resolves.toBe(200);
  });
});
