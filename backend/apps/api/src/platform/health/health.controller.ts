import { Controller, Get, Header, HttpStatus, Res } from '@nestjs/common';
import { BACKEND_VERSION } from '@tourpass/shared';
import type { Response } from 'express';

import { PrismaService } from '../database/prisma.service.js';
import { sentryEnabled } from '../observability/sentry.js';
import { StorageClient } from '../storage/s3.client.js';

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
 * **It reports only what it actually contacted.** The database is asked a query and the bucket
 * is asked for its own head; a component the environment does not configure is `skipped`, never
 * `ok`. A health check that passes for a component it never reached makes a bad deploy look like
 * a good one, which is worse than having no check (D41).
 */
@Controller('health')
export class HealthController {
  private readonly startedAt = Date.now();

  constructor(
    private readonly prisma: PrismaService,
    private readonly storage: StorageClient,
  ) {}

  /**
   * 200 while every component that exists answers, 503 as soon as one does not — a balancer
   * reads the status code, not the body, and taking a broken instance out of rotation is the
   * only reason it polls.
   */
  @Get()
  @Header('cache-control', 'no-store')
  async read(@Res({ passthrough: true }) res: Response): Promise<Health> {
    // Together, not one after the other: a slow bucket must not add its seconds to the
    // database's on a path a balancer polls every few seconds.
    const [database, storage] = await Promise.all([this.checkDatabase(), this.checkStorage()]);

    const checks: Health['checks'] = {
      database,
      storage,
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
   * The bucket's own head — the cheapest request that proves the credentials sign, the endpoint
   * answers and the bucket is there. `skipped` when the environment names no bucket at all,
   * because an absent bucket is a configuration this build supports (`TP-452`) and a wrong one
   * is not.
   */
  private async checkStorage(): Promise<{ state: CheckState; detail?: string }> {
    if (!this.storage.configured) {
      return { state: 'skipped', detail: 'STORAGE_BUCKET is not set' };
    }

    try {
      await this.storage.checkBucket();
      return { state: 'ok' };
    } catch (error) {
      // The name only. A bucket's error message carries the endpoint and sometimes the key id.
      return { state: 'failed', detail: error instanceof Error ? error.name : 'unknown error' };
    }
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
