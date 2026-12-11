import { Controller, Get, Header, HttpStatus, Res } from '@nestjs/common';
import { BACKEND_VERSION } from '@tourpass/shared';
import type { Response } from 'express';

import { PrismaService } from '../database/prisma.service.js';
import { sentryEnabled } from '../observability/sentry.js';

/** What one dependency reported. `skipped` is a component this build does not have yet. */
type CheckState = 'ok' | 'failed' | 'skipped';

interface Health {
  status: 'ok' | 'degraded';
  version: string;
  environment: string;
  uptimeSeconds: number;
  checks: Record<string, { state: CheckState; detail?: string }>;
}

/**
 * `/health` — the question a load balancer, a deploy script and a monitor all ask.
 *
 * Outside `api/v1` on purpose: it is not part of any portal's contract, it will never be
 * versioned, and Caddy is configured to poll this exact path (INFRASTRUCTURE.md §3.2). Open
 * without a session, because a checker that has to sign in is a checker that reports an outage
 * when sign-in breaks.
 *
 * **It reports only what it actually contacted.** `platform/storage/` does not exist yet, so
 * storage is `skipped`, not `ok`. A health check that passes for a component it never reached
 * makes a bad deploy look like a good one, which is worse than having no check (D41).
 */
@Controller('health')
export class HealthController {
  private readonly startedAt = Date.now();

  constructor(private readonly prisma: PrismaService) {}

  /**
   * 200 while every component that exists answers, 503 as soon as one does not — a balancer
   * reads the status code, not the body, and taking a broken instance out of rotation is the
   * only reason it polls.
   */
  @Get()
  @Header('cache-control', 'no-store')
  async read(@Res({ passthrough: true }) res: Response): Promise<Health> {
    const database = await this.checkDatabase();

    const checks: Health['checks'] = {
      database,
      storage: { state: 'skipped', detail: 'platform/storage is not built yet' },
      errorReporting: sentryEnabled()
        ? { state: 'ok' }
        : { state: 'skipped', detail: 'SENTRY_DSN is not set' },
    };

    const healthy = Object.values(checks).every((check) => check.state !== 'failed');
    res.status(healthy ? HttpStatus.OK : HttpStatus.SERVICE_UNAVAILABLE);

    return {
      status: healthy ? 'ok' : 'degraded',
      version: BACKEND_VERSION,
      environment: process.env['NODE_ENV'] ?? 'development',
      uptimeSeconds: Math.round((Date.now() - this.startedAt) / 1000),
      checks,
    };
  }

  /**
   * A query, not a ping: `$connect()` can succeed against a pool whose connections are all
   * broken, and a health check that only proves a socket opened has reported nothing.
   */
  private async checkDatabase(): Promise<{ state: CheckState; detail?: string }> {
    try {
      await this.prisma.$queryRaw`select 1`;
      return { state: 'ok' };
    } catch (error) {
      // The message can carry a connection string; the request id ties this line to the log
      // entry that has the stack.
      return { state: 'failed', detail: error instanceof Error ? error.name : 'unknown error' };
    }
  }
}
