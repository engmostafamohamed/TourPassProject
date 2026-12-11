import { Module } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { afterEach, describe, expect, it } from 'vitest';

import { PrismaService } from '../database/prisma.service.js';
import { HealthController } from './health.controller.js';

/**
 * A real Nest application over real HTTP, with the database faked.
 *
 * What matters about a health check is the status code a load balancer reads, and that is
 * decided by Nest, Express and `@Res({ passthrough: true })` together. Calling the method
 * directly would return an object and prove nothing about the thing that takes an instance out
 * of rotation.
 *
 * No `@nestjs/testing`: `portal-guards.spec.ts` already boots this way, and a second way to
 * start an application in tests is a second thing that can drift from how the API really starts.
 */
async function startWith(queryRaw: () => Promise<unknown>): Promise<NestExpressApplication> {
  @Module({
    controllers: [HealthController],
    providers: [{ provide: PrismaService, useValue: { $queryRaw: queryRaw } }],
  })
  class TestModule {}

  const app = await NestFactory.create<NestExpressApplication>(TestModule, { logger: false });
  // The same exclusion main.ts uses, because one of these tests is about exactly that.
  app.setGlobalPrefix('api/v1', { exclude: ['health'] });
  await app.listen(0);
  return app;
}

function urlOf(app: NestExpressApplication, path: string): string {
  const { port } = app.getHttpServer().address() as { port: number };
  return `http://127.0.0.1:${port}${path}`;
}

let running: NestExpressApplication | undefined;
afterEach(async () => {
  await running?.close();
  running = undefined;
});

describe('GET /health', () => {
  it('answers 200 and names the version when the database replies', async () => {
    running = await startWith(() => Promise.resolve([{ one: 1 }]));

    const response = await fetch(urlOf(running, '/health'));
    const body = (await response.json()) as Record<string, unknown>;

    expect(response.status).toBe(200);
    expect(body).toMatchObject({ status: 'ok', checks: { database: { state: 'ok' } } });
    expect(body['version']).toBeTypeOf('string');
  });

  it('answers 503 when the database does not, so a balancer takes the instance out', async () => {
    running = await startWith(() => Promise.reject(new Error('connection refused')));

    const response = await fetch(urlOf(running, '/health'));
    const body = (await response.json()) as { status: string; checks: Record<string, { state: string }> };

    expect(response.status).toBe(503);
    expect(body.status).toBe('degraded');
    expect(body.checks['database']?.state).toBe('failed');
  });

  it('does not repeat the database error, which can carry the connection string', async () => {
    running = await startWith(() =>
      Promise.reject(new Error('could not connect to postgresql://tourpass:hunter2@db:5432/tourpass')),
    );

    const written = await (await fetch(urlOf(running, '/health'))).text();

    expect(written).not.toContain('hunter2');
    expect(written).not.toContain('postgresql://');
  });

  it('reports storage as skipped rather than passing, because it is not built', async () => {
    running = await startWith(() => Promise.resolve([]));

    const body = (await (await fetch(urlOf(running, '/health'))).json()) as {
      checks: Record<string, { state: string }>;
    };

    expect(body.checks['storage']?.state).toBe('skipped');
    expect(body.checks['errorReporting']?.state).toBe('skipped');
  });

  it('sits outside api/v1, where a load balancer polls it', async () => {
    running = await startWith(() => Promise.resolve([]));

    expect((await fetch(urlOf(running, '/health'))).status).toBe(200);
    expect((await fetch(urlOf(running, '/api/v1/health'))).status).toBe(404);
  });

  it('is never cached, so a stale 200 cannot keep a broken instance in rotation', async () => {
    running = await startWith(() => Promise.resolve([]));

    const response = await fetch(urlOf(running, '/health'));

    expect(response.headers.get('cache-control')).toBe('no-store');
  });
});
